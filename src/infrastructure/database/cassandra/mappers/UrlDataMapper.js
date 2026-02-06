const Url = require("../../../../domain/entities/Url");
const { UrlSchema } = require("../schemas");

/**
 * UrlDataMapper - Converte entre entidades de domínio e records do banco
 *
 * Segue o padrão Data Mapper do DDD, isolando completamente
 * a camada de persistência da camada de domínio.
 *
 * Responsabilidades:
 * - Converter DB Row → Domain Entity
 * - Converter Domain Entity → DB Row
 * - Aplicar transformações necessárias (snake_case ↔ camelCase)
 */
class UrlDataMapper {
  /**
   * Converte uma row do Cassandra para entidade de domínio Url
   * @param {Object} row - Row retornada pelo driver
   * @param {number} [clickCount=0] - Contagem de cliques (de outra tabela)
   * @returns {Url}
   */
  static toDomain(row, clickCount = 0) {
    if (!row) {
      return null;
    }

    const cols = UrlSchema.columns;

    return new Url({
      shortCode: row[cols.SHORT_CODE],
      originalUrl: row[cols.ORIGINAL_URL],
      createdAt: row[cols.CREATED_AT],
      expiresAt: row[cols.EXPIRES_AT],
      clickCount,
    });
  }

  /**
   * Converte uma entidade Url para formato de persistência
   * @param {Url} entity - Entidade de domínio
   * @returns {Object} Objeto pronto para INSERT/UPDATE
   */
  static toPersistence(entity) {
    if (!entity) {
      return null;
    }

    const cols = UrlSchema.columns;

    return {
      [cols.SHORT_CODE]: entity.shortCode,
      [cols.ORIGINAL_URL]: entity.originalUrl,
      [cols.CREATED_AT]: entity.createdAt || new Date(),
      [cols.EXPIRES_AT]: entity.expiresAt,
    };
  }

  /**
   * Converte múltiplas rows para entidades
   * @param {Array<Object>} rows - Array de rows
   * @param {Map<string, number>} [clickCounts] - Map de shortCode → clickCount
   * @returns {Array<Url>}
   */
  static toDomainMany(rows, clickCounts = new Map()) {
    if (!rows || !Array.isArray(rows)) {
      return [];
    }

    const cols = UrlSchema.columns;

    return rows.map((row) => {
      const shortCode = row[cols.SHORT_CODE];
      const clickCount = clickCounts.get(shortCode) || 0;
      return this.toDomain(row, clickCount);
    });
  }

  /**
   * Extrai apenas campos específicos de uma row
   * @param {Object} row - Row do banco
   * @param {Array<string>} fields - Campos a extrair
   * @returns {Object}
   */
  static extractFields(row, fields) {
    if (!row) {
      return null;
    }

    const result = {};
    for (const field of fields) {
      if (row[field] !== undefined) {
        result[field] = row[field];
      }
    }
    return result;
  }
}

module.exports = UrlDataMapper;
