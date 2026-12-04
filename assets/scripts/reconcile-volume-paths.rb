require "find"
require "json"

module StartOSVolumePaths
  METADATA_KEY = "startos_shared_volume_mounts"
  # Moves whose Reference-mode links are not yet all retargeted.
  LINK_MOVES_KEY = "startos_shared_volume_link_moves"

  def self.reconcile!(mounts)
    pool = ActiveRecord::Base.connection_pool
    pool.with_connection do |db|
      db.transaction do
        metadata = pool.internal_metadata
        previous = JSON.parse(metadata[METADATA_KEY] || "{}")
        next if previous == mounts

        # A revoked mount's records remain inaccessible until its ID returns.
        moves = (previous.keys | mounts.keys).to_h do |id|
          detached = "/dev/null/shared-volumes/#{id}"
          [previous.fetch(id, detached), mounts.fetch(id, detached)]
        end.reject { |from, to| from == to }

        rewrite_library_paths(moves)
        pending = JSON.parse(metadata[LINK_MOVES_KEY] || "[]")
        pending = (pending.map { |from, to| [from, rewrite_path(to, moves)] } + moves.to_a)
          .reject { |from, to| from == to }.uniq
        metadata[METADATA_KEY] = JSON.generate(mounts)
        metadata[LINK_MOVES_KEY] = JSON.generate(pending)
      end
      repair_reference_links!(pool.internal_metadata)
    end
  end

  # Retargets only symlinks under a Reference-mode book whose new target lies
  # within that book's recorded reference roots.
  def self.repair_reference_links!(metadata)
    pending = JSON.parse(metadata[LINK_MOVES_KEY] || "[]")
    return if pending.empty?

    complete = true
    Book.unscoped.where.not(reference_target_roots: nil).where.not(file_path: [nil, ""]).find_each do |book|
      roots = book.reference_target_roots.map { |root| root.path.to_s }
      next if roots.empty?

      begin
        File.lstat(book.file_path)
      rescue SystemCallError
        complete = false
        next
      end
      Find.find(book.file_path) do |entry|
        next unless File.symlink?(entry)

        target = File.readlink(entry)
        moved = rewrite_path(target, pending)
        next if moved == target
        next unless roots.any? { |root| moved == root || moved.start_with?("#{root}/") }

        staged = File.join(File.dirname(entry), ".#{File.basename(entry)}.startos-relink")
        File.unlink(staged) if File.symlink?(staged)
        File.symlink(moved, staged)
        File.rename(staged, entry)
      rescue SystemCallError => error
        warn "Cannot retarget #{entry}: #{error.message}"
        complete = false
      end
    end
    metadata[LINK_MOVES_KEY] = "[]" if complete
  end

  def self.rewrite_library_paths(moves)
    rewrite_rows(Book.unscoped, moves, paths: %i[file_path], json: %i[reference_target_roots])
    rewrite_rows(DownloadClient.unscoped, moves, paths: %i[download_path])
    rewrite_rows(
      Download.unscoped, moves,
      paths: %i[download_path direct_book_path direct_destination_path direct_output_root direct_staging_path],
      json: %i[library_replacement_state post_processing_cleanup_state]
    )
    rewrite_rows(OwnedMediaImport.unscoped, moves, paths: %i[artifact_path destination_path library_path])
    rewrite_rows(
      Upload.unscoped, moves,
      paths: %i[cleanup_source_path destination_configured_root destination_path destination_root file_path library_path]
    )
    rewrite_rows(Setting.unscoped.where(key: %w[download_local_path download_remote_path]), moves, paths: %i[value])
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
    match = moves.find { |from, _| path == from || path.start_with?("#{from}/") }
    match ? match.last + path.delete_prefix(match.first) : path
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
