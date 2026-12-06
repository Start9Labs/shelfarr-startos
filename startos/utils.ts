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

type OutputPaths<Path> = {
  audiobookPath: Path
  ebookPath: Path
  comicbookPath: Path
}

function mapOutputPaths<A, B>(
  paths: OutputPaths<A>,
  map: (path: A) => B,
): OutputPaths<B> {
  return {
    audiobookPath: map(paths.audiobookPath),
    ebookPath: map(paths.ebookPath),
    comicbookPath: map(paths.comicbookPath),
  }
}

export function storageRoots(
  sources: Store['mediaSources'],
  volumes: readonly Pick<T.GrantedSharedVolume, 'name'>[],
) {
  return [
    ...sources.map((source) => mediaMountpoints[source]),
    ...volumes.map(({ name }) => sharedVolumePath(name)),
  ]
}

const normalizedPath = (path: string) =>
  posix.normalize(path).replace(/\/+$/, '')
const isInside = (path: string, root: string) => path.startsWith(`${root}/`)

/** Whether every path lies strictly beneath one of the roots. */
export function validMediaPaths(roots: readonly string[], paths: string[]) {
  return paths.every((path) => {
    const normalized = normalizedPath(path)
    return roots.some((root) => isInside(normalized, root))
  })
}

export function selectedOutputPaths(
  input: OutputPaths<string> & Pick<Store, 'mediaSources'>,
  grants: readonly T.GrantedSharedVolume[],
): OutputPaths<Store['audiobookPath']> | null {
  const writable = grants.filter(({ readonly }) => !readonly)
  const paths = mapOutputPaths(input, normalizedPath)
  const roots = storageRoots(input.mediaSources, writable)
  if (!validMediaPaths(roots, Object.values(paths))) return null

  return mapOutputPaths(paths, (path) => {
    for (const { id, name } of writable) {
      const root = sharedVolumePath(name)
      if (isInside(path, root))
        return { volumeId: id, subpath: path.slice(root.length + 1) }
    }
    return path
  })
}

/** A revoked output selection stays bound to its volume ID, never its name. */
export function resolveOutputPaths(
  store: OutputPaths<Store['audiobookPath']>,
  grants: readonly T.GrantedSharedVolume[],
): OutputPaths<string> {
  return mapOutputPaths(store, (path) => {
    if (typeof path === 'string') return normalizedPath(path)
    return resolveSharedVolumePath(grants, path.volumeId, path.subpath) ?? ''
  })
}

/** Null unless the subpath resolves strictly beneath this volume's grant. */
export function resolveSharedVolumePath(
  grants: readonly T.GrantedSharedVolume[],
  id: string,
  subpath: string,
): string | null {
  const grant = grants.find((v) => v.id === id)
  if (!grant) return null

  const root = sharedVolumePath(grant.name)
  const path = normalizedPath(`${root}/${subpath}`)
  return isInside(path, root) ? path : null
}

// Existing shared directories retain their ownership and permissions.
export const prepareMediaScript = `
for directory do
  if [ -d "$directory" ]; then continue; fi
  if [[ "$directory" == ${sharedVolumePath('')}* ]]; then
    # CIFS does not support chown.
    gosu "$PUID:$PGID" mkdir -p -- "$directory"
  else
    install -d -o "$PUID" -g "$PGID" -- "$directory"
  fi
done
`

// Reconcile credentials before the listener opens; registration claims an empty database.
export const bootstrapScript = String.raw`
require "json"
require "/assets/scripts/reconcile-volume-paths"
c = JSON.parse(ENV.fetch("STARTOS_CONFIG"))
qbittorrent_client = "qBittorrent (StartOS)"
nzbget_client = "NZBGet (StartOS)"
StartOSVolumePaths.reconcile!(
  c.fetch("sharedVolumeMounts"), local_client_names: [qbittorrent_client, nzbget_client]
)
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
  [qbittorrent_client, c.fetch("qbittorrentConnected"), c["qbittorrent"] && {
    client_type: "qbittorrent",
    url: c["qbittorrent"].fetch("url"),
    api_key: c["qbittorrent"].fetch("apiKey"),
    username: nil,
    password: nil,
    # qBittorrent owns the download location; imports follow its shared export.
    download_path: c["qbittorrent"].fetch("downloadPath")
  }],
  [nzbget_client, c.fetch("nzbgetConnected"), c["nzbget"] && {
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
