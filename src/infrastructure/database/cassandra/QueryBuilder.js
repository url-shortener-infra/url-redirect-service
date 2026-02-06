/**
 * QueryBuilder - Construtor fluente de queries CQL
 *
 * Evita strings SQL espalhadas pelo código, centralizando
 * a construção de queries de forma tipada e testável.
 *
 * @example
 * const query = QueryBuilder.select('urls')
 *   .columns(['short_code', 'original_url'])
 *   .where({ short_code: '?' })
 *   .limit(1)
 *   .build();
 */

class QueryBuilder {
  constructor() {
    this._operation = null;
    this._table = null;
    this._columns = ["*"];
    this._conditions = [];
    this._values = {};
    this._limit = null;
    this._allowFiltering = false;
    this._ttl = null;
    this._ifNotExists = false;
    this._counterColumn = null;
    this._counterValue = null;
  }

  /**
   * @param {string} table - Nome da tabela
   * @returns {QueryBuilder}
   */
  static select(table) {
    const builder = new QueryBuilder();
    builder._operation = "SELECT";
    builder._table = table;
    return builder;
  }

  /**
   * Inicia uma query INSERT
   * @param {string} table - Nome da tabela
   * @returns {QueryBuilder}
   */
  static insert(table) {
    const builder = new QueryBuilder();
    builder._operation = "INSERT";
    builder._table = table;
    return builder;
  }

  /**
   * Inicia uma query UPDATE
   * @param {string} table - Nome da tabela
   * @returns {QueryBuilder}
   */
  static update(table) {
    const builder = new QueryBuilder();
    builder._operation = "UPDATE";
    builder._table = table;
    return builder;
  }

  /**
   * @param {string} table - Nome da tabela
   * @returns {QueryBuilder}
   */
  static delete(table) {
    const builder = new QueryBuilder();
    builder._operation = "DELETE";
    builder._table = table;
    return builder;
  }

  /**
   * @param {Array<string>} columns - Lista de colunas
   * @returns {QueryBuilder}
   */
  columns(columns) {
    this._columns = columns;
    return this;
  }

  /**
   * @param {Object} values - Objeto { coluna: valor }
   * @returns {QueryBuilder}
   */
  values(values) {
    this._values = values;
    return this;
  }

  /**
   * @param {Object} conditions - Objeto { coluna: valor }
   * @returns {QueryBuilder}
   */
  where(conditions) {
    this._conditions = Object.entries(conditions).map(([key, value]) => ({
      column: key,
      operator: "=",
      value,
    }));
    return this;
  }

  /**
   * @param {number} limit - Número máximo de resultados
   * @returns {QueryBuilder}
   */
  limit(limit) {
    this._limit = parseInt(limit, 10);
    return this;
  }

  /**
   * @returns {QueryBuilder}
   */
  allowFiltering() {
    this._allowFiltering = true;
    return this;
  }

  /**
   * @param {number} seconds - Tempo em segundos
   * @returns {QueryBuilder}
   */
  ttl(seconds) {
    this._ttl = parseInt(seconds, 10);
    return this;
  }

  /**
   * @returns {QueryBuilder}
   */
  ifNotExists() {
    this._ifNotExists = true;
    return this;
  }

  /**
   * @param {string} column
   * @param {number} value
   * @returns {QueryBuilder}
   */
  incrementCounter(column, value = 1) {
    this._counterColumn = column;
    this._counterValue = value;
    return this;
  }

  /**
   * @returns {{ query: string, params: Array }}
   */
  build() {
    switch (this._operation) {
      case "SELECT":
        return this._buildSelect();
      case "INSERT":
        return this._buildInsert();
      case "UPDATE":
        return this._buildUpdate();
      case "DELETE":
        return this._buildDelete();
      default:
        throw new Error(`Unknown operation: ${this._operation}`);
    }
  }

  /**
   * @returns {string}
   */
  toSQL() {
    return this.build().query;
  }

  _buildSelect() {
    const cols = this._columns.join(", ");
    let query = `SELECT ${cols} FROM ${this._table}`;
    const params = [];

    if (this._conditions.length > 0) {
      const whereParts = this._conditions.map((c) => {
        params.push(c.value);
        return `${c.column} ${c.operator} ?`;
      });
      query += ` WHERE ${whereParts.join(" AND ")}`;
    }

    if (this._limit) {
      query += ` LIMIT ${this._limit}`;
    }

    if (this._allowFiltering) {
      query += " ALLOW FILTERING";
    }

    return { query, params };
  }

  _buildInsert() {
    const cols = Object.keys(this._values);
    const placeholders = cols.map(() => "?").join(", ");
    const params = Object.values(this._values);

    let query = `INSERT INTO ${this._table} (${cols.join(", ")}) VALUES (${placeholders})`;

    if (this._ifNotExists) {
      query += " IF NOT EXISTS";
    }

    if (this._ttl) {
      query += ` USING TTL ${this._ttl}`;
    }

    return { query, params };
  }

  _buildUpdate() {
    const params = [];
    let setClause;

    if (this._counterColumn) {
      setClause = `${this._counterColumn} = ${this._counterColumn} + ?`;
      params.push(this._counterValue);
    } else {
      const setCols = Object.keys(this._values);
      setClause = setCols
        .map((col) => {
          params.push(this._values[col]);
          return `${col} = ?`;
        })
        .join(", ");
    }

    let query = `UPDATE ${this._table} SET ${setClause}`;

    if (this._conditions.length > 0) {
      const whereParts = this._conditions.map((c) => {
        params.push(c.value);
        return `${c.column} ${c.operator} ?`;
      });
      query += ` WHERE ${whereParts.join(" AND ")}`;
    }

    return { query, params };
  }

  _buildDelete() {
    let query = `DELETE FROM ${this._table}`;
    const params = [];

    if (this._conditions.length > 0) {
      const whereParts = this._conditions.map((c) => {
        params.push(c.value);
        return `${c.column} ${c.operator} ?`;
      });
      query += ` WHERE ${whereParts.join(" AND ")}`;
    }

    return { query, params };
  }
}

module.exports = QueryBuilder;
