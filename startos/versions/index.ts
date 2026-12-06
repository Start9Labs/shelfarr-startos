import { VersionGraph } from '@start9labs/start-sdk'
import { current } from './current'
import { v_2026_11_16_1_2 } from './v2026.11.16.1_2'
import { v_2026_11_16_1_3 } from './v2026.11.16.1_3'

export const versionGraph = VersionGraph.of({
  current,
  other: [v_2026_11_16_1_3, v_2026_11_16_1_2],
})
