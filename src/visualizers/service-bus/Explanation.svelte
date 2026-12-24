<script lang="ts"></script>

<h2>Sending and receiving through a queue</h2>
<p>
  A producer sends a message to a <strong>queue</strong>. The queue holds it until a consumer takes it.
  Messages are received first in, first out, and each one goes to only
  one consumer.
</p>
<h3>Simplification note</h3>
<p>
  The message leaves the queue as soon as it is handed to the consumer, like Service Bus's
  receive-and-delete mode. The default peek-lock mode is not shown yet. Travel and processing times are
  made up, to be slow enough to watch.
</p>
