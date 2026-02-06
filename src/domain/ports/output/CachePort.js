class CachePort {
  async get(key) {
    throw new Error("Method get() must be implemented");
  }

  async set(key, value, ttl) {
    throw new Error("Method set() must be implemented");
  }

  async del(key) {
    throw new Error("Method del() must be implemented");
  }
}

module.exports = CachePort;
