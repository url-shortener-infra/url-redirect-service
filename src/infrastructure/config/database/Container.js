const Database = require("./Database");
const RedisClient = require("../RedisClient");

const CassandraUrlRepository = require("../../repositories/CassandraUrlRepository");
const RedisCacheAdapter = require("../../adapters/outbound/cache/RedisCacheAdapter");
const RedisEventPublisher = require("../../adapters/outbound/messaging/RedisEventPublisher");
const ConsoleLoggerAdapter = require("../../adapters/outbound/logging/ConsoleLoggerAdapter");

const GetOriginalUrlUseCase = require("../../../application/usecases/GetOriginalUrlUseCase");
const GetUrlStatsUseCase = require("../../../application/usecases/GetUrlStatsUseCase");

const RedirectService = require("../../../application/services/RedirectService");

const RedirectController = require("../../adapters/inbound/http/controllers/RedirectController");

class Container {
  constructor() {
    if (Container.instance) {
      return Container.instance;
    }

    this._instances = {};

    Container.instance = this;
  }

  static getInstance() {
    if (!Container.instance) {
      Container.instance = new Container();
    }
    return Container.instance;
  }

  getLogger() {
    if (!this._instances.logger) {
      this._instances.logger = new ConsoleLoggerAdapter({
        level: process.env.LOG_LEVEL || "info",
        json: process.env.LOG_JSON === "true",
        defaultContext: { service: "url-redirect-service" },
      });
    }
    return this._instances.logger;
  }

  getDatabase() {
    if (!this._instances.database) {
      this._instances.database = Database.getInstance();
    }
    return this._instances.database;
  }

  getRedisClient() {
    if (!this._instances.redisClient) {
      this._instances.redisClient = RedisClient.getInstance();
    }
    return this._instances.redisClient;
  }

  getUrlRepository() {
    if (!this._instances.urlRepository) {
      this._instances.urlRepository = new CassandraUrlRepository(
        this.getDatabase(),
        { logger: this.getLogger() },
      );
    }
    return this._instances.urlRepository;
  }

  getCache() {
    if (!this._instances.cache) {
      this._instances.cache = new RedisCacheAdapter(this.getRedisClient());
    }
    return this._instances.cache;
  }

  getEventPublisher() {
    if (!this._instances.eventPublisher) {
      this._instances.eventPublisher = RedisEventPublisher.getInstance();
    }
    return this._instances.eventPublisher;
  }

  getGetOriginalUrlUseCase() {
    if (!this._instances.getOriginalUrlUseCase) {
      this._instances.getOriginalUrlUseCase = new GetOriginalUrlUseCase(
        this.getUrlRepository(),
        this.getCache(),
        this.getEventPublisher(),
        { logger: this.getLogger() },
      );
    }
    return this._instances.getOriginalUrlUseCase;
  }

  getGetUrlStatsUseCase() {
    if (!this._instances.getUrlStatsUseCase) {
      this._instances.getUrlStatsUseCase = new GetUrlStatsUseCase(
        this.getUrlRepository(),
      );
    }
    return this._instances.getUrlStatsUseCase;
  }

  getRedirectService() {
    if (!this._instances.redirectService) {
      this._instances.redirectService = new RedirectService(
        this.getGetOriginalUrlUseCase(),
        this.getGetUrlStatsUseCase(),
      );
    }
    return this._instances.redirectService;
  }

  getRedirectController() {
    if (!this._instances.redirectController) {
      this._instances.redirectController = new RedirectController(
        this.getRedirectService(),
        { logger: this.getLogger() },
      );
    }
    return this._instances.redirectController;
  }
}

module.exports = Container;
