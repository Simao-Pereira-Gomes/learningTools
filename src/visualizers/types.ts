import type { Component } from 'svelte'

/** What each `visualizers/<id>/index.ts` exports by default. */
export interface VisualizerEntry {
  /** The URL path of the Visualizer: `#/<id>`. */
  id: string
  title: string
  summary: string
  component: Component
}
