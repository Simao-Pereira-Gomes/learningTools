import type { VisualizerEntry } from '../visualizers/types'

// Every folder under `visualizers/` registers itself, so adding one edits no shared file.
const modules = import.meta.glob<VisualizerEntry>('../visualizers/*/index.ts', {
  eager: true,
  import: 'default',
})

export const visualizers = Object.values(modules).sort((a, b) => a.title.localeCompare(b.title))
