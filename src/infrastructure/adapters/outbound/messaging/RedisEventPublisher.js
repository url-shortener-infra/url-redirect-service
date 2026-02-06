const Redis = require("ioredis");
const EventPublisherPort = require("../../../../domain/ports/output/EventPublisherPort");

class RedisEventPublisher extends EventPublisherPort {
  constructor() {
    super();

    if (RedisEventPublisher.instance) {
      return RedisEventPublisher.instance;
    }

    this.client = null;
    this.isConnected = false;

    this.maxStreamLength =
      parseInt(process.env.REDIS_STREAM_MAX_LENGTH) || 10000;

    RedisEventPublisher.instance = this;
  }

  async connect() {
    if (this.isConnected) {
      return this.client;
    }

    const host = process.env.REDIS_HOST || "localhost";
    const port = parseInt(process.env.REDIS_PORT) || 6379;

    this.client = new Redis({
      host,
      port,
      retryDelayOnFailover: 100,
      maxRetriesPerRequest: 3,
    });

    this.client.on("connect", () => {
      this.isConnected = true;
      console.log("EventPublisher conectado ao Redis (Streams)");
    });

    this.client.on("error", (error) => {
      console.error("Erro no EventPublisher Redis:", error.message);
    });

    return this.client;
  }

  async publish(streamKey, event) {
    if (!this.isConnected || !this.client) {
      console.warn("EventPublisher nao conectado, evento sera perdido");
      return null;
    }

    try {
      const eventData = event.toJSON ? event.toJSON() : event;

      const messageId = await this.client.xadd(
        streamKey,
        "MAXLEN",
        "~",
        this.maxStreamLength,
        "*",
        "eventType",
        eventData.eventType || "unknown",
        "shortCode",
        eventData.shortCode || "",
        "originalUrl",
        eventData.originalUrl || "",
        "accessedAt",
        eventData.accessedAt || new Date().toISOString(),
        "userAgent",
        eventData.userAgent || "",
        "ipAddress",
        eventData.ipAddress || "",
        "payload",
        JSON.stringify(eventData),
      );

      console.log(`Evento publicado no stream ${streamKey}: ${messageId}`);
      return messageId;
    } catch (error) {
      console.error("Erro ao publicar evento no stream:", error.message);
      return null;
    }
  }

  async disconnect() {
    if (this.client && this.isConnected) {
      await this.client.quit();
      this.isConnected = false;
      console.log("EventPublisher desconectado do Redis");
    }
  }

  static getInstance() {
    if (!RedisEventPublisher.instance) {
      RedisEventPublisher.instance = new RedisEventPublisher();
    }
    return RedisEventPublisher.instance;
  }
}

module.exports = RedisEventPublisher;
