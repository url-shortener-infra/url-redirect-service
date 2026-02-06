/**
 * Domain Errors Index
 *
 * Exporta todos os erros de domínio de forma centralizada.
 */

const DomainError = require("./DomainError");
const UrlNotFoundError = require("./UrlNotFoundError");
const UrlExpiredError = require("./UrlExpiredError");
const ValidationError = require("./ValidationError");

module.exports = {
  DomainError,
  UrlNotFoundError,
  UrlExpiredError,
  ValidationError,
};
