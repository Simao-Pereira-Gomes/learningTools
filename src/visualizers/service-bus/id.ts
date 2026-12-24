/** The Visualizer's URL path, which its Share links also name. */
export const SERVICE_BUS = 'service-bus'

/** The link to one of its Sandboxes or Scenarios. */
export const hrefFor = (scenarioId: string) => ['#', SERVICE_BUS, scenarioId].filter(Boolean).join('/')
