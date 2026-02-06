class DomainError extends Error {
  /**
   * @param {string} message
   * @param {string} [code]
   * @param {number} [statusCode=500]
   */
  constructor(message, code = "DOMAIN_ERROR", statusCode = 500) {
    super(message);

    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    this.timestamp = new Date().toISOString();

    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * @returns {Object}
   */
  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      statusCode: this.statusCode,
      timestamp: this.timestamp,
    };
  }
}

module.exports = DomainError;
