import { mediaStorage } from '../actions/mediaStorage'
import { setAdminPassword } from '../actions/setAdminPassword'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { outputPaths, storageRoots, validMediaPaths } from '../utils'

export const tasks = sdk.setupOnInit(async (effects) => {
  const password = await storeJson.read((s) => s.adminPassword).const(effects)
  if (!password)
    await sdk.action.createOwnTask(effects, setAdminPassword, 'critical', {
      reason: i18n('Set the admin password before signing in'),
    })
  const store = await storeJson.read().const(effects)
  const granted = await sdk.getSharedVolumes(effects).const()
  // A grant satisfies storage even while its volume is offline.
  if (
    store &&
    validMediaPaths(
      storageRoots(
        store.mediaSources,
        granted.map((v) => v.name),
      ),
      Object.values(outputPaths(store, granted)),
    )
  )
    await sdk.action.clearTask(effects, `${sdk.manifest.id}:${mediaStorage.id}`)
  else
    await sdk.action.createOwnTask(effects, mediaStorage, 'critical', {
      reason: i18n('Choose where Shelfarr stores your books'),
    })
})
