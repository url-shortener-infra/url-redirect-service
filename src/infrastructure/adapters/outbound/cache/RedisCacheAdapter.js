const CachePort = require("../../../../domain/ports/output/CachePort");

class RedisCacheAdapter extends CachePort {
  constructor(redisClient) {
    super();
    this.redisClient = redisClient;
  }

  async get(key) {
    return this.redisClient.get(key);
  }

  async set(key, value, ttl) {
    return this.redisClient.set(key, value, ttl);
  }

  async del(key) {
    return this.redisClient.del(key);
  }
}

module.exports = RedisCacheAdapter;
