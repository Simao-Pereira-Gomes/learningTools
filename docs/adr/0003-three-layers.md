# Engine, building blocks and visualizers are separate layers

The Engine knows nothing about queues or any tool. Building blocks (queue, fan-out, consumer, retry, dead-letter) are reusable concepts with replaceable behaviour. A Visualizer combines them with one tool's rules and names.

A concept moves into the building blocks only when a second Visualizer needs it, to avoid designing abstractions by guesswork. The second Visualizer is deliberately unlike the first (a circuit breaker after Service Bus) to expose what the Engine got wrong. The Engine targets message-flow systems; state-and-graph tools such as Git may live on the site without using it.
