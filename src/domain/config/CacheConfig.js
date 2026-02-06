const CacheConfig = Object.freeze({
  URL_PREFIX: process.env.CACHE_URL_PREFIX || "url:",
  DEFAULT_TTL: parseInt(process.env.CACHE_TTL, 10) || 3600,
  EVENT_CHANNEL: process.env.REDIS_EVENT_CHANNEL || "url.events",
  STREAM_MAX_LENGTH: parseInt(process.env.REDIS_STREAM_MAX_LENGTH, 10) || 10000,

  /**
   * @param {string} shortCode
   * @returns {string}
   */
  getUrlKey(shortCode) {
    return `${this.URL_PREFIX}${shortCode}`;
  },
});

module.exports = CacheConfig;
