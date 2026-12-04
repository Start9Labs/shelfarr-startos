import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

const outputPath = z.union([
  z.string(),
  z.looseObject({ volumeId: z.string(), subpath: z.string() }),
])

const shape = z.looseObject({
  adminPassword: z.string().nullable().catch(null),
  mediaSources: z.array(z.enum(['filebrowser', 'nextexplorer'])).catch([]),
  audiobookPath: outputPath.catch('/mnt/filebrowser/Shelfarr/audiobooks'),
  ebookPath: outputPath.catch('/mnt/filebrowser/Shelfarr/ebooks'),
  comicbookPath: outputPath.catch('/mnt/filebrowser/Shelfarr/comics'),
  audiobookshelfConnected: z.boolean().nullable().catch(null),
  qbittorrentConnected: z.boolean().catch(false),
  nzbgetConnected: z.boolean().catch(false),
  prowlarrConnected: z.boolean().nullable().catch(null),
})

export const storeJson = FileHelper.json(
  { base: sdk.volumes.startos, subpath: 'store.json' },
  shape,
)

export type Store = z.infer<typeof shape>
