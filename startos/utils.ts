import { posix } from 'node:path'
import type { T } from '@start9labs/start-sdk'
import {
  filebrowserMountpoint,
  nextexplorerMountpoint,
} from 'qbittorrent-startos/startos/utils'
import { Store } from './fileModels/store.json'

export const uiPort = 5056
export const uiHostId = 'ui-multi'
export const adminUsername = 'admin'
// Shared media paths must match qBittorrent, NZBGet and the file managers.
export const mediaMountpoints = {
  filebrowser: filebrowserMountpoint,
  nextexplorer: nextexplorerMountpoint,
} as const

// Must match qBittorrent's and the *arr packages' shared-volume mount path.
export const sharedVolumePath = (name: string) => `/mnt/volumes/${name}`

export type SharedVolume = {
  id: string
  name: string
  readonly: boolean
  mounted: boolean
}

/** Mountpoints of the selected file managers and the named shared volumes. */
export function storageRoots(
  sources: Store['mediaSources'],
  volumeNames: readonly string[],
) {
  return [
    ...sources.map((source) => mediaMountpoints[source]),
    ...volumeNames.map(sharedVolumePath),
  ]
}

/** Whether every path lies strictly beneath one of the roots. */
export function validMediaPaths(roots: readonly string[], paths: string[]) {
  return paths.every((path) => {
    const normalized = posix.normalize(path).replace(/\/+$/, '')
    return roots.some((root) => normalized.startsWith(`${root}/`))
  })
}

/** History with each grant's current name added. */
export function recordVolumeNames(
  history: Store['sharedVolumeNames'],
  grants: readonly Pick<T.GrantedSharedVolume, 'id' | 'name'>[],
): Store['sharedVolumeNames'] {
  const next = { ...history }
  for (const { id, name } of grants)
    if (!next[id]?.includes(name)) next[id] = [...(next[id] ?? []), name]
  return next
}

/**
 * Former mount path to current mount path for each granted volume. A name
 * more than one volume has held is left out, its paths being ambiguous.
 */
export function volumeRenames(
  history: Store['sharedVolumeNames'],
  grants: readonly Pick<T.GrantedSharedVolume, 'id' | 'name'>[],
): [string, string][] {
  const all = recordVolumeNames(history, grants)
  const holders = new Map<string, number>()
  for (const names of Object.values(all))
    for (const name of names) holders.set(name, (holders.get(name) ?? 0) + 1)
  return grants.flatMap(({ id, name }) =>
    all[id]
      .filter((former) => former !== name && holders.get(former) === 1)
      .map((former): [string, string] => [
        sharedVolumePath(former),
        sharedVolumePath(name),
      ]),
  )
}

export function renamedPath(path: string, renames: [string, string][]) {
  const normalized = posix.normalize(path)
  for (const [from, to] of renames)
    if (normalized === from || normalized.startsWith(`${from}/`))
      return to + normalized.slice(from.length)
  return path
}

/** Stored output folders, following renames of the volumes they are on. */
export function outputPaths(
  store: Pick<
    Store,
    'audiobookPath' | 'ebookPath' | 'comicbookPath' | 'sharedVolumeNames'
  >,
  grants: readonly Pick<T.GrantedSharedVolume, 'id' | 'name'>[],
) {
  const renames = volumeRenames(store.sharedVolumeNames, grants)
  return {
    audiobookPath: renamedPath(store.audiobookPath, renames),
    ebookPath: renamedPath(store.ebookPath, renames),
    comicbookPath: renamedPath(store.comicbookPath, renames),
  }
}

// Existing shared directories retain their ownership and permissions.
export const prepareMediaScript = `
missing=()
for directory do
  if [ ! -d "$directory" ]; then missing+=("$directory"); fi
done
for directory in "\${missing[@]}"; do
  install -d -o 1000 -g 1000 -- "$directory"
done
`

// Reconcile credentials before the listener opens; registration claims an empty database.
export const bootstrapScript = String.raw`
require "json"
c = JSON.parse(ENV.fetch("STARTOS_CONFIG"))
# Every recorded path under a renamed volume's former mount path follows it.
renames = c.fetch("volumeRenames")
unless renames.empty?
  [ActiveRecord::Base, (SolidQueue::Record if defined?(SolidQueue::Record))].compact.each do |model|
    conn = model.connection
    conn.transaction do
      (conn.tables - %w[schema_migrations ar_internal_metadata]).each do |table|
        conn.columns(table).select { |column| %i[string text json].include?(column.type) }.each do |column|
          t = conn.quote_table_name(table)
          n = conn.quote_column_name(column.name)
          renames.each do |from, to|
            rows = conn.exec_update(ActiveRecord::Base.sanitize_sql_array([
              "UPDATE #{t} SET #{n} = CASE WHEN #{n} = ? THEN ? ELSE REPLACE(REPLACE(#{n}, ?, ?), ?, ?) END " \
              "WHERE #{n} = ? OR instr(#{n}, ?) > 0 OR instr(#{n}, ?) > 0",
              from, to, "#{from}/", "#{to}/", "#{from}\"", "#{to}\"", from, "#{from}/", "#{from}\""
            ]))
            puts "Shared volume renamed: #{table}.#{column.name}: #{rows} rows #{from} -> #{to}" if rows > 0
          end
        end
      end
    end
  end
end
SettingsService.seed_defaults!
User.transaction do
  user = User.active.find_or_initialize_by(username: "admin")
  password = c.fetch("adminPassword")
  if user.new_record? || !user.authenticate(password)
    user.assign_attributes(name: "Administrator", role: :admin, password: password, password_confirmation: password)
    user.save!
    user.reset_failed_logins!
    user.sessions.destroy_all
  elsif !user.admin?
    user.update!(role: :admin)
  end
end
SettingsService.set(:auth_disabled, false)
{
  audiobook_output_path: c.fetch("audiobookPath"),
  ebook_output_path: c.fetch("ebookPath"),
  comicbook_output_path: c.fetch("comicbookPath")
}.each do |key, path|
  raise "Output folder is not writable: #{path}" unless File.writable?(path)
  SettingsService.set(key, path)
end
if c["prowlarrConnected"] == false
  SettingsService.set(:indexer_provider, "none") if SettingsService.active_indexer_provider == "prowlarr"
  SettingsService.set(:prowlarr_url, "")
  SettingsService.set(:prowlarr_api_key, "")
elsif c["prowlarr"]
  SettingsService.set(:prowlarr_url, c["prowlarr"].fetch("url"))
  SettingsService.set(:prowlarr_api_key, c["prowlarr"].fetch("apiKey"))
  SettingsService.set(:indexer_provider, "prowlarr")
end
# Library IDs are user-owned in Shelfarr and scoped to the selected platform; never reuse another platform's IDs.
if c["audiobookshelf"] == false
  SettingsService.set(:audiobookshelf_url, "")
  SettingsService.set(:audiobookshelf_api_key, "")
elsif c["audiobookshelf"]
  abs = c.fetch("audiobookshelf")
  settings = {
    library_platform: "audiobookshelf",
    audiobookshelf_url: abs.fetch("url"),
    audiobookshelf_api_key: abs.fetch("apiKey")
  }
  if SettingsService.active_library_platform != "audiobookshelf"
    %w[audiobook ebook comicbook].each do |format|
      settings["audiobookshelf_#{format}_library_id".to_sym] = ""
      settings["audiobookshelf_#{format}_scan_library_ids".to_sym] = ""
    end
  end
  changed = settings.any? { |key, value| SettingsService.get(key) != value }
  settings.each { |key, value| SettingsService.set(key, value) }
  AudiobookshelfLibrarySyncJob.perform_later if changed
end
[
  ["qBittorrent (StartOS)", c.fetch("qbittorrentConnected"), c["qbittorrent"] && {
    client_type: "qbittorrent",
    url: c["qbittorrent"].fetch("url"),
    api_key: c["qbittorrent"].fetch("apiKey"),
    username: nil,
    password: nil,
    # qBittorrent owns the download location; imports follow its shared export.
    download_path: c["qbittorrent"].fetch("downloadPath")
  }],
  ["NZBGet (StartOS)", c.fetch("nzbgetConnected"), c["nzbget"] && {
    client_type: "nzbget",
    url: c["nzbget"].fetch("url"),
    username: c["nzbget"].fetch("username"),
    password: c["nzbget"].fetch("password"),
    api_key: nil,
    # The import root must follow NZBGet's published completed-download folder.
    download_path: c["nzbget"].fetch("downloadPath")
  }]
].each do |name, connected, attributes|
  client = DownloadClient.find_by(name: name)
  if !connected
    client&.destroy!
  elsif attributes
    # Must name a category seeded by NZBGet.
    client ||= DownloadClient.new(name: name, priority: 0, category: "shelfarr")
    client.assign_attributes(attributes.merge(enabled: true))
    client.save!
  end
end
`
