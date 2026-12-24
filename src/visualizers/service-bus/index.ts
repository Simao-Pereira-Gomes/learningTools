import type { VisualizerEntry } from '../types'
import ServiceBusRoute from './ServiceBusRoute.svelte'

export default {
  id: 'service-bus',
  title: 'Azure Service Bus',
  summary: 'Send messages to a queue and watch consumers share the work.',
  component: ServiceBusRoute,
} satisfies VisualizerEntry
