const DomainError = require("./DomainError");

/**
 * UrlNotFoundError - Erro quando URL não é encontrada
 *
 * Lançado quando um shortCode não existe no banco de dados.
 */
class UrlNotFoundError extends DomainError {
  /**
   * @param {string} shortCode - O código curto que não foi encontrado
   */
  constructor(shortCode) {
    super(
      `URL not found: ${shortCode}`,
      "URL_NOT_FOUND",
      404
    );

    this.shortCode = shortCode;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      shortCode: this.shortCode,
    };
  }
}

module.exports = UrlNotFoundError;
