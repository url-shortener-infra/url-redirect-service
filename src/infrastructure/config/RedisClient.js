const Redis = require("ioredis");

class RedisClient {
  constructor() {
    if (RedisClient.instance) {
      return RedisClient.instance;
    }

    this.client = null;
    this.isConnected = false;

    this.enabled = process.env.REDIS_ENABLED === "true";
    RedisClient.instance = this;
  }

  async connect() {
    if (!this.enabled) {
      console.log("Redis cache disabled");
      return null;
    }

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
      console.log("Connected to Redis successfully");
    });

    this.client.on("error", (error) => {
      console.error("Redis error:", error.message);
    });

    return this.client;
  }

  async get(key) {
    if (!this.enabled || !this.client) return null;
    try {
      return await this.client.get(key);
    } catch (error) {
      console.error("Error fetching from cache:", error.message);
      return null;
    }
  }

  async set(key, value, ttl = 3600) {
    if (!this.enabled || !this.client) return;
    try {
      await this.client.setex(key, ttl, value);
    } catch (error) {
      console.error("Error saving to cache:", error.message);
    }
  }

  async del(key) {
    if (!this.enabled || !this.client) return;
    try {
      await this.client.del(key);
    } catch (error) {
      console.error("Error removing from cache:", error.message);
    }
  }

  async disconnect() {
    if (this.client && this.isConnected) {
      await this.client.quit();
      this.isConnected = false;
      console.log("Disconnected from Redis");
    }
  }

  static getInstance() {
    if (!RedisClient.instance) {
      RedisClient.instance = new RedisClient();
    }
    return RedisClient.instance;
  }
}

module.exports = RedisClient;
