# Simulate tools in the browser instead of connecting to real services

Visualizers model each tool's behaviour in the browser and never call the real service. This keeps a public site free of credentials and running cost, and lets simulated time be paused and slowed. The cost is that behaviour can drift from the real tool, so each behaviour rule has a test citing official documentation and each Visualizer states its simplifications.
