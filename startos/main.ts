import { writeFile } from 'node:fs/promises'
import { FileHelper, z } from '@start9labs/start-sdk'
import { manifest as nzbgetManifest } from 'nzbget-startos/startos/manifest'
import { credentialsShape } from 'nzbget-startos/startos/fileModels/credentials'
import {
  uiHostId as nzbgetHostId,
  uiPort as nzbgetPort,
} from 'nzbget-startos/startos/utils'
import { manifest as filebrowserManifest } from 'filebrowser-quantum-startos/startos/manifest'
import { manifest as nextexplorerManifest } from 'nextexplorer-startos/startos/manifest'
import { manifest as qbittorrentManifest } from 'qbittorrent-startos/startos/manifest'
import {
  downloadLocationFile,
  downloadLocationShape,
} from 'qbittorrent-startos/startos/fileModels/downloadLocation'
import { manifest as prowlarrManifest } from 'prowlarr-startos/startos/manifest'
import { manifest as audiobookshelfManifest } from 'audiobookshelf-startos/startos/manifest'
import {
  publicApiKeyFile as audiobookshelfKeyFile,
  uiPort as audiobookshelfPort,
} from 'audiobookshelf-startos/startos/utils'
import {
  uiHostId as qbittorrentHostId,
  uiPort as qbittorrentPort,
} from 'qbittorrent-startos/startos/utils'
import {
  uiHostId as prowlarrHostId,
  uiPort as prowlarrPort,
} from 'prowlarr-startos/startos/utils'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  bootstrapScript,
  mediaMountpoints,
  prepareMediaScript,
  resolveOutputPaths,
  resolveSharedVolumePath,
  sharedVolumePath,
  storageRoots,
  uiPort,
  validMediaPaths,
} from './utils'

const sharedDownloadFields = {
  sharedVolume: z
    .looseObject({ id: z.string(), subpath: z.string() })
    .nullable()
    .catch(null),
}
const qbittorrentLocationShape =
  downloadLocationShape.extend(sharedDownloadFields)
const nzbgetCredentialsShape = credentialsShape.extend(sharedDownloadFields)

type DownloadLocation = {
  downloadPath: string | null
  sharedVolume: z.infer<typeof sharedDownloadFields.sharedVolume>
}

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Shelfarr!'))
  const store = await storeJson.read().const(effects)
  if (!store?.adminPassword)
    throw new Error(i18n('Set the admin password before signing in'))

  // Granting, revoking, renaming or changing a shared volume re-runs main.
  const granted = await sdk.getSharedVolumes(effects).const()
  const output = resolveOutputPaths(store, granted)
  const outputPaths = Object.values(output)
  const grantedRoots = storageRoots(store.mediaSources, granted)
  if (!validMediaPaths(grantedRoots, outputPaths))
    throw new Error(
      i18n('Output folders must be inside selected storage, not its root.'),
    )

  for (const id of store.mediaSources) {
    if (!(await sdk.getServiceManifest(effects, id, (m) => m !== null).const()))
      throw new Error(
        i18n(
          'Selected storage is not installed. Install it or change Media Storage.',
        ),
      )
  }

  const audiobookshelfAddress = store.audiobookshelfConnected
    ? await sdk.host
        .getBridgeAddress(effects, {
          packageId: 'audiobookshelf',
          hostId: 'ui-multi',
          internalPort: audiobookshelfPort,
          ssl: false,
        })
        .const()
    : null
  const qbittorrentAddress = store.qbittorrentConnected
    ? await sdk.host
        .getBridgeAddress(effects, {
          packageId: 'qbittorrent',
          hostId: qbittorrentHostId,
          internalPort: qbittorrentPort,
          ssl: false,
        })
        .const()
    : null
  const nzbgetAddress = store.nzbgetConnected
    ? await sdk.host
        .getBridgeAddress(effects, {
          packageId: 'nzbget',
          hostId: nzbgetHostId,
          internalPort: nzbgetPort,
          ssl: false,
        })
        .const()
    : null
  const prowlarrAddress = store.prowlarrConnected
    ? await sdk.host
        .getBridgeAddress(effects, {
          packageId: 'prowlarr',
          hostId: prowlarrHostId,
          internalPort: prowlarrPort,
          ssl: false,
        })
        .const()
    : null

  let mounts = sdk.Mounts.of()
    .mountVolume({
      volume: sdk.volumes.main,
      subpath: 'storage',
      mountpoint: '/rails/storage',
      readonly: false,
    })
    .mountVolume({
      volume: sdk.volumes.main,
      subpath: 'tmp',
      mountpoint: '/rails/tmp',
      readonly: false,
    })
    .mountAssets({ subpath: null, mountpoint: '/assets', type: 'directory' })
  if (store.mediaSources.includes('filebrowser'))
    mounts = mounts.mountDependency<typeof filebrowserManifest>({
      dependencyId: 'filebrowser',
      volumeId: 'data',
      subpath: null,
      mountpoint: mediaMountpoints.filebrowser,
      readonly: false,
    })
  if (store.mediaSources.includes('nextexplorer'))
    mounts = mounts.mountDependency<typeof nextexplorerManifest>({
      dependencyId: 'nextexplorer',
      volumeId: 'data',
      subpath: null,
      mountpoint: mediaMountpoints.nextexplorer,
      readonly: false,
    })
  if (audiobookshelfAddress)
    mounts = mounts.mountDependency<typeof audiobookshelfManifest>({
      dependencyId: 'audiobookshelf',
      volumeId: 'public',
      subpath: null,
      mountpoint: '/mnt/audiobookshelf',
      readonly: true,
    })
  if (qbittorrentAddress)
    mounts = mounts.mountDependency<typeof qbittorrentManifest>({
      dependencyId: 'qbittorrent',
      volumeId: 'public',
      subpath: null,
      mountpoint: '/mnt/qbittorrent',
      readonly: true,
    })
  if (nzbgetAddress)
    mounts = mounts.mountDependency<typeof nzbgetManifest>({
      dependencyId: 'nzbget',
      volumeId: 'public',
      subpath: null,
      mountpoint: '/mnt/nzbget',
      readonly: true,
    })
  if (prowlarrAddress)
    mounts = mounts.mountDependency<typeof prowlarrManifest>({
      dependencyId: 'prowlarr',
      volumeId: 'public',
      subpath: null,
      mountpoint: '/mnt/prowlarr',
      readonly: true,
    })

  const sub = sdk.SubContainer.of(
    effects,
    { imageId: 'shelfarr' },
    mounts,
    'shelfarr-sub',
  )

  const mountedIds = new Set<string>()
  for (const { id, name, readonly } of granted) {
    const outcome = await sub.tryMountSharedVolume({
      id,
      mountpoint: sharedVolumePath(name),
      readonly,
    })
    if (outcome.kind === 'mounted') mountedIds.add(id)
  }
  const writableRoots = storageRoots(
    store.mediaSources,
    granted.filter((v) => mountedIds.has(v.id) && !v.readonly),
  )
  if (!validMediaPaths(writableRoots, outputPaths))
    throw new Error(
      i18n(
        'An output folder is on a shared volume that is unavailable or read-only. Make it available and give Shelfarr read/write access, or change Media Storage.',
      ),
    )

  const requireDownloadPath = (
    client: string,
    location: DownloadLocation | null,
  ) => {
    const shared = location?.sharedVolume
    const path = shared
      ? resolveSharedVolumePath(granted, shared.id, shared.subpath)
      : location?.downloadPath
    if (path?.includes('\\'))
      throw new Error(
        i18n(
          '${client}’s download path contains a backslash, which Shelfarr treats as a folder separator. Rename the volume or choose a different download folder.',
          { client },
        ),
      )
    if (!path || !validMediaPaths(grantedRoots, [path]))
      throw new Error(
        i18n(
          '${client} must download to a folder in a file manager selected in Media Storage or on a shared volume granted to Shelfarr. Change its download location or Shelfarr’s storage, or disconnect it.',
          { client },
        ),
      )
    return path
  }

  const readKey = async (path: string) =>
    (
      await FileHelper.string(await sub.subpath(path))
        .read()
        .const(effects)
    )?.trim() || null
  const audiobookshelfKey = audiobookshelfAddress
    ? await readKey(`/mnt/audiobookshelf/${audiobookshelfKeyFile}`)
    : null
  const qbittorrentKey = qbittorrentAddress
    ? await readKey('/mnt/qbittorrent/api-key')
    : null
  const qbittorrentLocation = qbittorrentAddress
    ? await FileHelper.json(
        await sub.subpath(`/mnt/qbittorrent/${downloadLocationFile}`),
        qbittorrentLocationShape,
      )
        .read(({ downloadPath, sharedVolume }) => ({
          downloadPath,
          sharedVolume,
        }))
        .const(effects)
    : null
  const qbittorrentDownloadPath =
    qbittorrentAddress && qbittorrentKey
      ? requireDownloadPath('qBittorrent', qbittorrentLocation)
      : null
  const prowlarrKey = prowlarrAddress
    ? await readKey('/mnt/prowlarr/api-key')
    : null
  const nzbgetCredentials = nzbgetAddress
    ? await FileHelper.json(
        await sub.subpath('/mnt/nzbget/credentials.json'),
        nzbgetCredentialsShape,
      )
        .read(({ username, password, downloadPath, sharedVolume }) => ({
          username,
          password,
          downloadPath,
          sharedVolume,
        }))
        .const(effects)
    : null
  const nzbgetDownloadPath =
    nzbgetCredentials?.downloadPath || nzbgetCredentials?.sharedVolume
      ? requireDownloadPath('NZBGet', nzbgetCredentials)
      : null
  await writeFile(
    `${await sub.rootfs}/usr/local/share/ca-certificates/startos.crt`,
    await sdk.getRootCa(effects),
  )

  const env = {
    PUID: '1000',
    PGID: '1000',
    TZ: 'Etc/UTC',
    HTTP_PORT: String(uiPort),
    TMPDIR: '/rails/tmp',
    DISABLE_AUTH: 'false',
  }
  return sdk.Daemons.of(effects)
    .addOneshot('trust-ca', {
      subcontainer: sub,
      exec: { command: ['update-ca-certificates'] },
      requires: [],
    })
    .addOneshot('prepare-media', {
      subcontainer: sub,
      exec: {
        command: [
          'bash',
          '-ec',
          prepareMediaScript,
          'prepare-media',
          ...outputPaths,
        ],
        env,
      },
      requires: [],
    })
    .addOneshot('bootstrap', {
      subcontainer: sub,
      exec: {
        command: sdk.useEntrypoint([
          'bash',
          '-ec',
          './bin/rails db:prepare && ./bin/rails runner "$STARTOS_BOOTSTRAP"',
        ]),
        env: {
          ...env,
          STARTOS_BOOTSTRAP: bootstrapScript,
          STARTOS_CONFIG: JSON.stringify({
            ...store,
            ...output,
            sharedVolumeMounts: Object.fromEntries(
              granted.map(({ id, name }) => [id, sharedVolumePath(name)]),
            ),
            // A withdrawn export clears Shelfarr's cached credential.
            audiobookshelf: audiobookshelfAddress
              ? audiobookshelfKey
                ? {
                    url: `http://${audiobookshelfAddress}`,
                    apiKey: audiobookshelfKey,
                  }
                : false
              : store.audiobookshelfConnected === false
                ? false
                : null,
            qbittorrent:
              qbittorrentAddress && qbittorrentKey && qbittorrentDownloadPath
                ? {
                    url: `http://${qbittorrentAddress}`,
                    apiKey: qbittorrentKey,
                    downloadPath: qbittorrentDownloadPath,
                  }
                : null,
            nzbget:
              nzbgetAddress && nzbgetCredentials && nzbgetDownloadPath
                ? {
                    url: `http://${nzbgetAddress}`,
                    username: nzbgetCredentials.username,
                    password: nzbgetCredentials.password,
                    downloadPath: nzbgetDownloadPath,
                  }
                : null,
            prowlarr:
              prowlarrAddress && prowlarrKey
                ? { url: `http://${prowlarrAddress}`, apiKey: prowlarrKey }
                : null,
          }),
        },
      },
      requires: ['trust-ca', 'prepare-media'],
    })
    .addDaemon('primary', {
      subcontainer: sub,
      exec: {
        command: sdk.useEntrypoint(),
        runAsInit: true,
        env: { ...env, SOLID_QUEUE_IN_PUMA: '1' },
      },
      ready: {
        display: i18n('Web Interface'),
        fn: () =>
          sdk.healthCheck.checkWebUrl(
            effects,
            `http://127.0.0.1:${uiPort}/up`,
            {
              successMessage: i18n('The web interface is ready'),
              errorMessage: i18n('The web interface is not ready'),
            },
          ),
      },
      requires: ['bootstrap'],
    })
    .addHealthCheck('shared-volumes', () =>
      granted.length
        ? {
            ready: {
              display: i18n('Shared Volumes'),
              gracePeriod: 0,
              trigger: sdk.trigger.onceTrigger,
              fn: () => {
                const available: string[] = []
                const unavailable: string[] = []
                for (const { id, name } of granted)
                  (mountedIds.has(id) ? available : unavailable).push(name)
                const messages = [
                  available.length &&
                    i18n('Available under /mnt/volumes: ${names}', {
                      names: available.join(', '),
                    }),
                  unavailable.length &&
                    i18n('Not available: ${names}', {
                      names: unavailable.join(', '),
                    }),
                ]
                return {
                  result: unavailable.length ? 'failure' : 'success',
                  message: messages.filter(Boolean).join('\n'),
                }
              },
            },
            requires: [],
          }
        : null,
    )
})
