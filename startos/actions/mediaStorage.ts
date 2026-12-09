import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { resolveOutputPaths, selectedOutputPaths } from '../utils'

const { InputSpec, Value } = sdk

export const mediaStorage = sdk.Action.withInput(
  'media-storage',
  async () => ({
    name: i18n('Media Storage'),
    description: i18n(
      'Choose storage and output folders. Shared volumes Shelfarr has access to are mounted at /mnt/volumes/<volume name>. Changing storage restarts Shelfarr but does not move files.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),
  InputSpec.of({
    mediaSources: Value.multiselect({
      name: i18n('Storage'),
      description: i18n(
        'FileBrowser Quantum: /mnt/filebrowser. NextExplorer: /mnt/nextexplorer, with one folder per location. Leave empty to use only shared volumes.',
      ),
      values: {
        filebrowser: 'FileBrowser Quantum',
        nextexplorer: 'NextExplorer',
      },
      default: [],
    }),
    audiobookPath: Value.text({
      name: i18n('Audiobook Folder'),
      required: true,
      default: '/mnt/filebrowser/Shelfarr/audiobooks',
    }),
    ebookPath: Value.text({
      name: i18n('Ebook Folder'),
      required: true,
      default: '/mnt/filebrowser/Shelfarr/ebooks',
    }),
    comicbookPath: Value.text({
      name: i18n('Comic Folder'),
      required: true,
      default: '/mnt/filebrowser/Shelfarr/comics',
    }),
  }),
  async ({ effects }) => {
    const store = await storeJson.read().once()
    const granted = await sdk.getSharedVolumes(effects).once()
    return (
      store && {
        mediaSources: store.mediaSources,
        ...resolveOutputPaths(store, granted),
      }
    )
  },
  async ({ effects, input }) => {
    const granted = await sdk.getSharedVolumes(effects).once()
    const paths = selectedOutputPaths(input, granted)
    if (!paths)
      throw new Error(
        i18n(
          'Output folders must be below a selected file manager or a shared volume with read/write access.',
        ),
      )
    await storeJson.update(
      effects,
      (s) => s && { ...s, mediaSources: input.mediaSources, ...paths },
    )
  },
)
