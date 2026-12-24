export type Panel = "compose" | "subscribe" | { inspect: string };

export const ui = $state({
  panel: null as Panel | null,
  // The message being written is kept, so that one property can be changed and it sent again.
  subject: "order",
  properties: [
    { name: "region", value: "EU" },
    { name: "total", value: "50" },
  ],
});
