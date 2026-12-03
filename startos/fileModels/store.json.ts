import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

const shape = z.looseObject({
  adminPassword: z.string().nullable().catch(null),
  mediaSources: z.array(z.enum(['filebrowser', 'nextexplorer'])).catch([]),
  audiobookPath: z.string().catch('/mnt/filebrowser/Shelfarr/audiobooks'),
  ebookPath: z.string().catch('/mnt/filebrowser/Shelfarr/ebooks'),
  comicbookPath: z.string().catch('/mnt/filebrowser/Shelfarr/comics'),
  audiobookshelfConnected: z.boolean().nullable().catch(null),
  qbittorrentConnected: z.boolean().catch(false),
  nzbgetConnected: z.boolean().catch(false),
  prowlarrConnected: z.boolean().nullable().catch(null),
  // Every name each shared volume, by id, has been granted under. Never pruned.
  sharedVolumeNames: z.record(z.string(), z.array(z.string())).catch({}),
})

export const storeJson = FileHelper.json(
  { base: sdk.volumes.startos, subpath: 'store.json' },
  shape,
)

export type Store = z.infer<typeof shape>
