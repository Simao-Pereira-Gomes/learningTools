# Runs are deterministic and shared as their list of actions

The Engine produces the same result from the same scenario, seed and timed actions. It never depends on wall-clock time or unseeded randomness. This allows rewinding, rehearsing, and Share links with no server: the Run is encoded after the `#` in the URL, or saved to a file when too large.

A link from an older Engine version is replayed on the current one. It carries a fingerprint of the shared state, and a warning appears only if the replayed state differs.

## Considered Options

- Storing a state snapshot: longer links, no history, and old state formats to keep readable.
- Keeping old builds online for exact replay: could be added later.
- Refusing old links: they would break too often.

## Link size

A link is capped at 2,000 characters; a longer Run is offered as a file holding the same code. Measured with Actions a few seconds apart, a link holds about 290 sends to a queue, 195 mixed queue Actions, or 155 topic publishes with two properties (`src/visualizers/service-bus/shareSize.test.ts`). The code is gzip-compressed, whose checksum is what tells a damaged link from an old one.
