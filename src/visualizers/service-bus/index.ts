import type { VisualizerEntry } from '../types'
import ServiceBus from './ServiceBus.svelte'

export default {
  id: 'service-bus',
  title: 'Azure Service Bus',
  summary: 'Send messages to a queue and watch a consumer receive them.',
  component: ServiceBus,
} satisfies VisualizerEntry
