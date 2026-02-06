/**
 * LoggerPort - Abstração para logging
 *
 * Define o contrato que qualquer implementação de logger deve seguir.
 * Permite trocar facilmente entre console, winston, pino, etc.
 */
class LoggerPort {
  /**
   * Log de nível debug (desenvolvimento)
   * @param {string} message - Mensagem
   * @param {Object} [context] - Contexto adicional
   */
  debug(message, context = {}) {
    throw new Error("Method 'debug' must be implemented");
  }

  /**
   * Log de nível info (operacional)
   * @param {string} message - Mensagem
   * @param {Object} [context] - Contexto adicional
   */
  info(message, context = {}) {
    throw new Error("Method 'info' must be implemented");
  }

  /**
   * Log de nível warn (alertas)
   * @param {string} message - Mensagem
   * @param {Object} [context] - Contexto adicional
   */
  warn(message, context = {}) {
    throw new Error("Method 'warn' must be implemented");
  }

  /**
   * Log de nível error (erros)
   * @param {string} message - Mensagem
   * @param {Object} [context] - Contexto adicional (pode incluir error object)
   */
  error(message, context = {}) {
    throw new Error("Method 'error' must be implemented");
  }

  /**
   * Cria um logger filho com contexto adicional
   * @param {Object} context - Contexto a ser adicionado em todos os logs
   * @returns {LoggerPort}
   */
  child(context = {}) {
    throw new Error("Method 'child' must be implemented");
  }
}

module.exports = LoggerPort;
