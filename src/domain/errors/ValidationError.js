const DomainError = require("./DomainError");

/**
 * ValidationError - Erro de validação de dados
 *
 * Lançado quando dados não passam nas regras de validação.
 * Contém lista de erros específicos para cada campo.
 */
class ValidationError extends DomainError {
  /**
   * @param {string[]} errors - Lista de mensagens de erro
   * @param {string} [entity] - Nome da entidade sendo validada
   */
  constructor(errors = [], entity = "Entity") {
    super(
      `Validation failed for ${entity}`,
      "VALIDATION_ERROR",
      400
    );

    this.errors = errors;
    this.entity = entity;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      entity: this.entity,
      errors: this.errors,
    };
  }

  /**
   * Cria ValidationError a partir de resultado de validação
   * @param {{ valid: boolean, errors: string[] }} validationResult
   * @param {string} entity
   * @returns {ValidationError|null}
   */
  static fromValidationResult(validationResult, entity = "Entity") {
    if (validationResult.valid) {
      return null;
    }
    return new ValidationError(validationResult.errors, entity);
  }
}

module.exports = ValidationError;
