import type { VisualizerEntry } from '../types'
import { SERVICE_BUS } from './id'
import ServiceBusRoute from './ServiceBusRoute.svelte'

export default {
  id: SERVICE_BUS,
  title: 'Azure Service Bus',
  summary: 'Send messages to a queue and watch consumers share the work, or publish to a topic with filtered subscriptions.',
  component: ServiceBusRoute,
} satisfies VisualizerEntry
