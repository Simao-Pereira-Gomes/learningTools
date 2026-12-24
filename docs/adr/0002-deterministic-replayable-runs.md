# Runs are deterministic and shared as their list of actions

The Engine produces the same result from the same scenario, seed and timed actions. It never depends on wall-clock time or unseeded randomness. This allows rewinding, rehearsing, and Share links with no server: the Run is encoded after the `#` in the URL, or saved to a file when too large.

A link from an older Engine version is replayed on the current one. It carries a fingerprint of the shared state, and a warning appears only if the replayed state differs.

## Considered Options

- Storing a state snapshot: longer links, no history, and old state formats to keep readable.
- Keeping old builds online for exact replay: could be added later.
- Refusing old links: they would break too often.
