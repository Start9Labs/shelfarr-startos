require "json"

module StartOSVolumePaths
  METADATA_KEY = "startos_shared_volume_mounts"
  DETACHED_VOLUME_ROOT = "/dev/null/shared-volumes/"
  REFERENCE_MOUNTS_KEY = "startos_reference_mounts"

  def self.reconcile!(mounts, local_client_names:)
    pool = ActiveRecord::Base.connection_pool
    pool.with_connection do |db|
      db.transaction do
        metadata = pool.internal_metadata
        previous = JSON.parse(metadata[METADATA_KEY] || "{}")
        next if previous == mounts

        preserve_reference_mounts!(metadata, previous, mounts)
        # A revoked mount's records remain inaccessible until its ID returns.
        moves = (previous.keys | mounts.keys).to_h do |id|
          detached = DETACHED_VOLUME_ROOT + id
          [previous.fetch(id, detached), mounts.fetch(id, detached)]
        end.reject { |from, to| from == to }

        rewrite_library_paths(moves, local_client_names)
        metadata[METADATA_KEY] = JSON.generate(mounts)
      end
    end
  end

  # An existing Reference root keeps its source volume ID when names change.
  def self.preserve_reference_mounts!(metadata, previous, mounts)
    saved = JSON.parse(metadata[REFERENCE_MOUNTS_KEY] || "{}")
    return if previous.empty? && saved.empty?

    roots = Book.unscoped.where.not(file_path: [nil, ""]).where.not(reference_target_roots: nil)
      .pluck(:reference_target_roots).flat_map do |raw|
        Book.load_reference_target_roots(raw).map { |root| root.path.to_s }
      end.uniq
    owners = mounts.invert
    reserved = (saved.keys | previous.keys).filter_map do |id|
      paths = (saved.fetch(id, []) | Array(previous[id])).select do |path|
        roots.any? { |root| path_at_or_below?(root, path) || path_at_or_below?(path, root) }
      end
      conflict = paths.find { |path| owners.key?(path) && owners[path] != id }
      if conflict
        raise "Reference imports still use the original volume at #{conflict}. Choose a different name for the new volume or remove its Shelfarr grant."
      end
      [id, paths] unless paths.empty?
    end.to_h
    metadata[REFERENCE_MOUNTS_KEY] = JSON.generate(reserved)
  end

  def self.rewrite_library_paths(moves, local_client_names)
    rewrite_rows(Book.unscoped, moves, paths: %i[file_path])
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
