const UrlRepositoryPort = require("../../domain/ports/output/UrlRepositoryPort");
const { ValidationError } = require("../../domain/errors");
const CassandraBaseRepository = require("../database/cassandra/CassandraBaseRepository");
const QueryBuilder = require("../database/cassandra/QueryBuilder");
const { UrlDataMapper } = require("../database/cassandra/mappers");
const { UrlSchema, UrlClickSchema } = require("../database/cassandra/schemas");

/**
 * @implements {UrlRepositoryPort}
 */
class CassandraUrlRepository extends UrlRepositoryPort {
  /**
   * @param {Object} database
   * @param {Object} [options]
   * @param {Object} [options.logger]
   */
  constructor(database, options = {}) {
    super();

    this.logger = options.logger || console;

    this.urlsRepo = new CassandraBaseRepository(
      database,
      UrlSchema.tableName,
      options,
    );

    this.clicksRepo = new CassandraBaseRepository(
      database,
      UrlClickSchema.tableName,
      options,
    );
  }

  /**
   * @param {string} shortCode
   * @returns {Promise<Url|null>}
   */
  async findByShortCode(shortCode) {
    const urlRow = await this._fetchUrlData(shortCode);

    if (!urlRow) {
      return null;
    }

    const clickCount = await this._fetchClickCount(shortCode);

    return UrlDataMapper.toDomain(urlRow, clickCount);
  }

  /**
   * @param {string} shortCode
   * @returns {Promise<void>}
   */
  async incrementClickCount(shortCode) {
    const { query, params } = QueryBuilder.update(UrlClickSchema.tableName)
      .incrementCounter(UrlClickSchema.columns.CLICK_COUNT, 1)
      .where({ [UrlClickSchema.columns.SHORT_CODE]: shortCode })
      .build();

    await this.clicksRepo.execute(query, params);
  }

  /**
   * @param {string} shortCode
   * @returns {Promise<string|null>}
   */
  async findOriginalUrl(shortCode) {
    const row = await this.urlsRepo.findOne(
      { [UrlSchema.columns.SHORT_CODE]: shortCode },
      [UrlSchema.columns.ORIGINAL_URL],
    );

    return row ? row[UrlSchema.columns.ORIGINAL_URL] : null;
  }

  /**
   * @param {string} shortCode
   * @returns {Promise<boolean>}
   */
  async exists(shortCode) {
    return this.urlsRepo.exists({
      [UrlSchema.columns.SHORT_CODE]: shortCode,
    });
  }

  /**
   * @param {string} shortCode
   * @returns {Promise<number>}
   */
  async getClickCount(shortCode) {
    return this._fetchClickCount(shortCode);
  }

  /**
   * @param {Url} urlEntity
   * @returns {Promise<Url>}
   */
  async save(urlEntity) {
    const validation = UrlSchema.validate(urlEntity);
    if (!validation.valid) {
      throw new ValidationError(validation.errors, "Url");
    }

    const data = UrlDataMapper.toPersistence(urlEntity);

    await this.urlsRepo.insert(data);

    return urlEntity;
  }

  /**
   * @param {string} shortCode
   * @returns {Promise<void>}
   */
  async delete(shortCode) {
    await this.urlsRepo.delete({
      [UrlSchema.columns.SHORT_CODE]: shortCode,
    });
  }

  /**
   * @param {Array<string>} shortCodes
   * @returns {Promise<Array<Url>>}
   */
  async findManyByShortCodes(shortCodes) {
    const promises = shortCodes.map((code) => this.findByShortCode(code));
    const results = await Promise.all(promises);
    return results.filter((url) => url !== null);
  }

  /**
   * @private
   */
  async _fetchUrlData(shortCode) {
    const { query, params } = QueryBuilder.select(UrlSchema.tableName)
      .columns(UrlSchema.selectFields)
      .where({ [UrlSchema.columns.SHORT_CODE]: shortCode })
      .limit(1)
      .build();

    const result = await this.urlsRepo.execute(query, params);

    return result.rowLength > 0 ? result.first() : null;
  }

  /**
   * @private
   */
  async _fetchClickCount(shortCode) {
    const { query, params } = QueryBuilder.select(UrlClickSchema.tableName)
      .columns([UrlClickSchema.columns.CLICK_COUNT])
      .where({ [UrlClickSchema.columns.SHORT_CODE]: shortCode })
      .build();

    const result = await this.clicksRepo.execute(query, params);

    if (result.rowLength > 0) {
      const row = result.first();
      const count = row[UrlClickSchema.columns.CLICK_COUNT];
      return count ? Number(count) : 0;
    }

    return 0;
  }
}

module.exports = CassandraUrlRepository;
