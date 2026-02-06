class EventPublisherPort {
  async publish(channel, event) {
    throw new Error("Method publish() must be implemented");
  }

  async disconnect() {
    throw new Error("Method disconnect() must be implemented");
  }
}

module.exports = EventPublisherPort;
