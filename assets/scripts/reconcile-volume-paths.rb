require "find"
require "json"

module StartOSVolumePaths
  METADATA_KEY = "startos_shared_volume_mounts"
  DETACHED_VOLUME_ROOT = "/dev/null/shared-volumes/"
  # Moves whose Reference-mode links are not yet all retargeted.
  LINK_MOVES_KEY = "startos_shared_volume_link_moves"

  def self.reconcile!(mounts, local_client_names:, library_roots:)
    pool = ActiveRecord::Base.connection_pool
    pool.with_connection do |db|
      db.transaction do
        metadata = pool.internal_metadata
        previous = JSON.parse(metadata[METADATA_KEY] || "{}")
        next if previous == mounts

        # A revoked mount's records remain inaccessible until its ID returns.
        moves = (previous.keys | mounts.keys).to_h do |id|
          detached = DETACHED_VOLUME_ROOT + id
          [previous.fetch(id, detached), mounts.fetch(id, detached)]
        end.reject { |from, to| from == to }

        rewrite_library_paths(moves, local_client_names)
        pending = JSON.parse(metadata[LINK_MOVES_KEY] || "[]")
        pending = (pending.map { |from, to| [from, rewrite_path(to, moves)] } + moves.to_a)
          .reject { |from, to| from == to }.uniq
        metadata[METADATA_KEY] = JSON.generate(mounts)
        metadata[LINK_MOVES_KEY] = JSON.generate(pending)
      end
      repair_reference_links!(pool.internal_metadata, library_roots)
    end
  end

  def self.repair_reference_links!(metadata, library_roots)
    pending = JSON.parse(metadata[LINK_MOVES_KEY] || "[]")
    return if pending.empty?

    complete = true
    Book.unscoped.where.not(reference_target_roots: nil).where.not(file_path: [nil, ""]).find_each do |book|
      roots = book.reference_target_roots.map { |root| root.path.to_s }
      next if roots.empty?

      path = book.file_path
      # A flat import's folder is an output root shared with other writers' links.
      if library_roots.include?(path.chomp("/"))
        warn "Not retargeting Reference links in output root #{path} for book ##{book.id}"
      elsif File.lstat(path).directory?
        Find.find(path, ignore_error: false) do |entry|
          complete = false unless repair_reference_link!(entry, pending, roots)
        end
      else
        # Find.find rejects a dangling root symlink before yielding it.
        complete = false unless repair_reference_link!(path, pending, roots)
      end
    rescue SystemCallError => error
      warn "Cannot reconcile Reference links for book ##{book.id}: #{error.message}"
      complete = false
    end
    metadata[LINK_MOVES_KEY] = "[]" if complete
  end

  def self.repair_reference_link!(entry, pending, roots)
    return true unless File.lstat(entry).symlink?

    target = File.readlink(entry)
    candidates = pending.filter_map do |move|
      moved = rewrite_path(target, [move])
      moved if moved != target && roots.any? { |root| path_at_or_below?(moved, root) }
    end.uniq
    return true if candidates.empty?
    return false unless candidates.one?
    return false if roots.any? { |root| path_at_or_below?(target, root) }

    moved = candidates.first
    # The detached path is private to Shelfarr's database.
    return false if moved.start_with?(DETACHED_VOLUME_ROOT)

    staged = File.join(File.dirname(entry), ".#{File.basename(entry)}.startos-relink")
    File.unlink(staged) if File.symlink?(staged)
    File.symlink(moved, staged)
    # A concurrent writer's replacement of the entry is left in place.
    unless File.symlink?(entry) && File.readlink(entry) == target
      File.unlink(staged)
      return true
    end

    File.rename(staged, entry)
    true
  end

  def self.rewrite_library_paths(moves, local_client_names)
    rewrite_rows(Book.unscoped, moves, paths: %i[file_path], json: %i[reference_target_roots])
    rewrite_rows(DownloadClient.unscoped, moves, paths: %i[download_path])
    rewrite_rows(
      Download.unscoped, moves,
      paths: %i[direct_book_path direct_destination_path direct_output_root direct_staging_path],
      json: %i[library_replacement_state post_processing_cleanup_state]
    )
    # Reported paths from other clients may use a different filesystem.
    local_clients = DownloadClient.unscoped.where(name: local_client_names)
    rewrite_rows(
      Download.unscoped.where(download_client_id: local_clients.select(:id)),
      moves, paths: %i[download_path]
    )
    rewrite_rows(OwnedMediaImport.unscoped, moves, paths: %i[artifact_path destination_path library_path])
    rewrite_rows(
      Upload.unscoped, moves,
      paths: %i[cleanup_source_path destination_configured_root destination_path destination_root file_path library_path]
    )
    # The remote path belongs to the download server's filesystem.
    rewrite_rows(Setting.unscoped.where(key: "download_local_path"), moves, paths: %i[value])
  end

  def self.rewrite_rows(scope, moves, paths:, json: [])
    fields = paths + json
    scope.select(:id, *fields).find_each do |record|
      updates = fields.filter_map do |field|
        value = record[field]
        next unless value

        rewritten = json.include?(field) ? rewrite_json(value, moves) : rewrite_path(value, moves)
        [field, rewritten] unless rewritten == value
      end.to_h
      record.update_columns(updates) unless updates.empty?
    end
  end

  def self.rewrite_path(path, moves)
    match = moves.find { |from, _| path_at_or_below?(path, from) }
    match ? match.last + path.delete_prefix(match.first) : path
  end

  def self.path_at_or_below?(path, root)
    path == root || path.start_with?("#{root}/")
  end

  def self.rewrite_json(raw, moves)
    value = JSON.parse(raw)
    updated = rewrite_json_value(value, moves)
    updated == value ? raw : JSON.generate(updated)
  rescue JSON::ParserError
    raw
  end

  def self.rewrite_json_value(value, moves)
    case value
    when Hash then value.transform_values { |child| rewrite_json_value(child, moves) }
    when Array then value.map { |child| rewrite_json_value(child, moves) }
    when String then rewrite_path(value, moves)
    else value
    end
  end
end
