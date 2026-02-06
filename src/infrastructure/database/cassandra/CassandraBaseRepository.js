class CassandraBaseRepository {
  /**
   * @param {Object} database
   * @param {string} tableName
   * @param {Object} [options]
   * @param {Object} [options.logger]
   */
  constructor(database, tableName, options = {}) {
    if (!database) {
      throw new Error("Database instance is required");
    }
    if (!tableName) {
      throw new Error("Table name is required");
    }

    this.database = database;
    this.tableName = tableName;
    this.logger = options.logger || null;

    this.defaultQueryOptions = {
      prepare: true,
    };
  }

  /**
   * @returns {Object}
   */
  get client() {
    return this.database.getClient();
  }

  /**
   * @param {string} payload
   * @param {*} [fallback={}]
   * @returns {Object}
   */
  parseJsonSafe(payload, fallback = {}) {
    if (payload === null || payload === undefined) {
      return fallback;
    }

    if (typeof payload === "object") {
      return payload;
    }

    try {
      return JSON.parse(payload);
    } catch (error) {
      const message = `[ParseError] Falha ao decodificar JSON: ${payload}`;
      if (this.logger && typeof this.logger.warn === "function") {
        this.logger.warn(message, error.message);
      } else {
        console.warn(message, error.message);
      }
      return fallback;
    }
  }

  /**
   * @param {string} query
   * @param {Array} [params=[]]
   * @param {Object} [options={}]
   * @returns {Promise<Object>}
   */
  async execute(query, params = [], options = {}) {
    const queryOptions = {
      ...this.defaultQueryOptions,
      ...options,
    };

    return this.client.execute(query, params, queryOptions);
  }

  /**
   * @param {Object} conditions
   * @param {Array<string>} [fields=["*"]]
   * @returns {Promise<Object|null>}
   */
  async findOne(conditions, fields = ["*"]) {
    const { whereClause, params } = this._buildWhereClause(conditions);
    const fieldsClause = this._buildFieldsClause(fields);

    const query = `SELECT ${fieldsClause} FROM ${this.tableName} WHERE ${whereClause} LIMIT 1`;
    const result = await this.execute(query, params);

    return result.rowLength > 0 ? result.first() : null;
  }

  /**
   * @param {Object} conditions
   * @param {Array<string>} [fields=["*"]]
   * @param {Object} [options={}]
   * @returns {Promise<Array>}
   */
  async findMany(conditions, fields = ["*"], options = {}) {
    const { whereClause, params } = this._buildWhereClause(conditions);
    const fieldsClause = this._buildFieldsClause(fields);

    let query = `SELECT ${fieldsClause} FROM ${this.tableName} WHERE ${whereClause}`;

    if (options.limit) {
      query += ` LIMIT ${parseInt(options.limit, 10)}`;
    }

    if (options.allowFiltering) {
      query += " ALLOW FILTERING";
    }

    const result = await this.execute(query, params);
    return result.rows || [];
  }

  /**
   * @param {Object} conditions
   * @param {string} counterColumn
   * @param {number} [value=1]
   * @returns {Promise<void>}
   */
  async incrementCounter(conditions, counterColumn, value = 1) {
    const { whereClause, params } = this._buildWhereClause(conditions);

    const query = `UPDATE ${this.tableName} SET ${counterColumn} = ${counterColumn} + ? WHERE ${whereClause}`;
    const queryParams = [value, ...params];

    await this.execute(query, queryParams);
  }

  /**
   * @param {Object} data
   * @param {Object} [options={}]
   * @returns {Promise<Object>}
   */
  async insert(data, options = {}) {
    const columns = Object.keys(data);
    const placeholders = columns.map(() => "?").join(", ");
    const params = Object.values(data);

    let query = `INSERT INTO ${this.tableName} (${columns.join(", ")}) VALUES (${placeholders})`;

    if (options.ifNotExists) {
      query += " IF NOT EXISTS";
    }

    if (options.ttl) {
      query += ` USING TTL ${parseInt(options.ttl, 10)}`;
    }

    return this.execute(query, params);
  }

  /**
   * @param {Object} conditions
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  async update(conditions, data) {
    const { whereClause, params: whereParams } =
      this._buildWhereClause(conditions);

    const setColumns = Object.keys(data);
    const setClause = setColumns.map((col) => `${col} = ?`).join(", ");
    const setParams = Object.values(data);

    const query = `UPDATE ${this.tableName} SET ${setClause} WHERE ${whereClause}`;
    const params = [...setParams, ...whereParams];

    return this.execute(query, params);
  }

  /**
   * @param {Object} conditions
   * @returns {Promise<Object>}
   */
  async delete(conditions) {
    const { whereClause, params } = this._buildWhereClause(conditions);

    const query = `DELETE FROM ${this.tableName} WHERE ${whereClause}`;
    return this.execute(query, params);
  }

  /**
   * @param {Object} conditions
   * @returns {Promise<boolean>}
   */
  async exists(conditions) {
    const row = await this.findOne(conditions, ["*"]);
    return row !== null;
  }

  /**
   * @param {Object} conditions
   * @returns {Promise<number>}
   */
  async count(conditions) {
    const { whereClause, params } = this._buildWhereClause(conditions);

    const query = `SELECT COUNT(*) as count FROM ${this.tableName} WHERE ${whereClause}`;
    const result = await this.execute(query, params);

    if (result.rowLength > 0) {
      const row = result.first();
      return Number(row.count);
    }

    return 0;
  }

  /**
   * @param {Array<{query: string, params: Array}>} queries - Array de queries
   * @returns {Promise<void>}
   */
  async batch(queries) {
    const batchQueries = queries.map(({ query, params }) => ({
      query,
      params,
    }));

    await this.client.batch(batchQueries, this.defaultQueryOptions);
  }

  /**
   * @private
   */
  _buildWhereClause(conditions) {
    const keys = Object.keys(conditions);
    const whereClause = keys.map((k) => `${k} = ?`).join(" AND ");
    const params = Object.values(conditions);

    return { whereClause, params };
  }

  /**
   * @private
   */
  _buildFieldsClause(fields) {
    return Array.isArray(fields) ? fields.join(", ") : "*";
  }
}

module.exports = CassandraBaseRepository;
