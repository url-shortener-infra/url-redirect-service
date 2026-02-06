const GetOriginalUrlPort = require("../../domain/ports/input/GetOriginalUrlPort");
const UrlAccessedEvent = require("../../domain/events/UrlAccessedEvent");
const { UrlExpiredError } = require("../../domain/errors");
const CacheConfig = require("../../domain/config/CacheConfig");

class GetOriginalUrlUseCase extends GetOriginalUrlPort {
  /**
   * @param {Object} urlRepository
   * @param {Object} cache
   * @param {Object} eventPublisher
   * @param {Object} [options]
   * @param {Object} [options.logger]
   */
  constructor(urlRepository, cache, eventPublisher, options = {}) {
    super();

    this.urlRepository = urlRepository;
    this.cache = cache;
    this.eventPublisher = eventPublisher;
    this.logger = options.logger || console;
  }

  /**
   * @param {string} shortCode
   * @param {Object} [requestContext]
   * @returns {Promise<string|null>}
   * @throws {UrlExpiredError}
   */
  async execute(shortCode, requestContext = {}) {
    const cacheKey = CacheConfig.getUrlKey(shortCode);

    const cachedUrl = await this.cache.get(cacheKey);

    if (cachedUrl) {
      this.logger.debug?.("Cache HIT", { shortCode }) ||
        this.logger.info?.(`Cache HIT for: ${shortCode}`);

      this._handleUrlAccessed(shortCode, cachedUrl, requestContext);
      return cachedUrl;
    }

    this.logger.debug?.("Cache MISS", { shortCode }) ||
      this.logger.info?.(`Cache MISS for: ${shortCode}`);

    const url = await this.urlRepository.findByShortCode(shortCode);

    if (!url) {
      return null;
    }

    if (url.isExpired()) {
      throw new UrlExpiredError(shortCode, url.expiresAt);
    }

    await this.cache.set(cacheKey, url.originalUrl, CacheConfig.DEFAULT_TTL);

    this._handleUrlAccessed(shortCode, url.originalUrl, requestContext);

    return url.originalUrl;
  }

  /**
   * @private
   */
  _handleUrlAccessed(shortCode, originalUrl, requestContext) {
    this._incrementClicksAsync(shortCode);
    this._publishUrlAccessedEvent(shortCode, originalUrl, requestContext);
  }

  /**
   * @private
   */
  _incrementClicksAsync(shortCode) {
    this.urlRepository.incrementClickCount(shortCode).catch((error) => {
      this.logger.error?.(`Error incrementing clicks for ${shortCode}`, {
        error,
      }) || this.logger.error?.(`Error incrementing clicks: ${error.message}`);
    });
  }

  /**
   * @private
   */
  _publishUrlAccessedEvent(shortCode, originalUrl, requestContext) {
    const event = new UrlAccessedEvent({
      shortCode,
      originalUrl,
      accessedAt: new Date().toISOString(),
      userAgent: requestContext.userAgent || null,
      ipAddress: requestContext.ipAddress || null,
    });

    this.eventPublisher
      .publish(CacheConfig.EVENT_CHANNEL, event)
      .catch((error) => {
        this.logger.error?.(`Error publishing event for ${shortCode}`, {
          error,
        }) || this.logger.error?.(`Error publishing event: ${error.message}`);
      });
  }
}

module.exports = GetOriginalUrlUseCase;
