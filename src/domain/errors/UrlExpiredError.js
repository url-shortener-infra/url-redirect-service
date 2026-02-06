const DomainError = require("./DomainError");

/**
 * UrlExpiredError - Erro quando URL está expirada
 *
 * Lançado quando uma URL existe mas já passou da data de expiração.
 * HTTP 410 Gone é o código apropriado para recursos que não existem mais.
 */
class UrlExpiredError extends DomainError {
  /**
   * @param {string} shortCode - O código curto da URL expirada
   * @param {Date} [expiredAt] - Data de expiração
   */
  constructor(shortCode, expiredAt = null) {
    super(
      `URL expired: ${shortCode}`,
      "URL_EXPIRED",
      410
    );

    this.shortCode = shortCode;
    this.expiredAt = expiredAt;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      shortCode: this.shortCode,
      expiredAt: this.expiredAt,
    };
  }
}

module.exports = UrlExpiredError;
