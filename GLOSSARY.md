# learningTools

Interactive visualizers that explain how developer tools and patterns work, used mainly to teach colleagues.

## Language

### The site

**Visualizer**:
A self-contained explanation of one tool or pattern, offering a **Sandbox** and **Scenarios**.
_Avoid_: Demo, mini-project, app

**Sandbox**:
The mode where the viewer performs **Actions** freely and watches what happens.
_Avoid_: Playground, free mode

**Scenario**:
A guided starting setup and explanation that teaches one idea.
_Avoid_: Lesson, tutorial, example

**Simplification note**:
An on-screen statement of where a **Visualizer** differs from the real tool.
_Avoid_: Disclaimer

### Simulation

**Engine**:
The tool-agnostic simulation of time, **Actors**, **Messages**, failures and replay.
_Avoid_: Pipeline, framework, core

**Building block**:
A reusable concept, such as a **Queue** or a retry, shared by more than one **Visualizer**.
_Avoid_: Component, widget

**Actor**:
A participant in a simulation that sends, holds or receives **Messages**.
_Avoid_: Node, entity

**Action**:
Something the viewer does at a point in simulated time, such as sending a **Message** or crashing a **Consumer**.
_Avoid_: Command, input

**Run**:
One simulation from its starting setup through all its **Actions**. The same Run always replays the same way.
_Avoid_: Session, recording

**Moment**:
A point in simulated time within a **Run**.
_Avoid_: Frame, snapshot, step

**Share link**:
A URL that reproduces a **Run**, paused at the **Moment** it was shared.
_Avoid_: Permalink, export

### Messaging

**Message**:
A unit of information passed between **Actors**.
_Avoid_: Packet

**Producer**:
An **Actor** that sends or publishes **Messages**.

**Producer**:
An **Actor** that sends or publishes **Messages**.

**Consumer**:
An **Actor** that receives and processes **Messages**.
_Avoid_: Worker, receiver

**Queue**:
A holding place where each **Message** is processed by one **Consumer**.

**Topic**:
A publishing point that gives a copy of each **Message** to every matching **Subscription**.
_Avoid_: Exchange (RabbitMQ's own term)

**Subscription**:
A named stream of **Messages** from a **Topic**, optionally narrowed by a filter.
_Avoid_: Binding (RabbitMQ's own term)

**Peek-lock**:
Receiving a **Message** by locking it until it is settled. The **lock** keeps other **Consumers** from taking it, and expires if it is not settled in time.

**Delivery count**:
How many times a **Message** has been handed to a **Consumer**.

**Peek-lock**:
Receiving a **Message** by locking it until it is settled. The **lock** keeps other **Consumers** from taking it, and expires if it is not settled in time.

**Delivery count**:
How many times a **Message** has been handed to a **Consumer**.

**Dead-letter queue**:
Where **Messages** that cannot be processed are set aside.
_Avoid_: Poison queue, error queue
