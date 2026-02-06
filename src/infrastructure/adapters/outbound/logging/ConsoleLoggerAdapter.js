const LoggerPort = require("../../../../domain/ports/output/LoggerPort");

class ConsoleLoggerAdapter extends LoggerPort {
  /**
   * @param {Object} [options]
   * @param {string} [options.level='info']
   * @param {Object} [options.defaultContext={}]
   * @param {boolean} [options.json=false]
   */
  constructor(options = {}) {
    super();

    this.level = options.level || process.env.LOG_LEVEL || "info";
    this.defaultContext = options.defaultContext || {};
    this.json = options.json || process.env.LOG_JSON === "true";

    this.levels = {
      debug: 0,
      info: 1,
      warn: 2,
      error: 3,
    };
  }

  /**
   * @private
   */
  _shouldLog(level) {
    return this.levels[level] >= this.levels[this.level];
  }

  /**
   * @private
   */
  _format(level, message, context) {
    const timestamp = new Date().toISOString();
    const mergedContext = { ...this.defaultContext, ...context };

    if (this.json) {
      return JSON.stringify({
        timestamp,
        level,
        message,
        ...mergedContext,
      });
    }

    const contextStr =
      Object.keys(mergedContext).length > 0
        ? ` ${JSON.stringify(mergedContext)}`
        : "";

    return `[${timestamp}] [${level.toUpperCase()}] ${message}${contextStr}`;
  }

  debug(message, context = {}) {
    if (this._shouldLog("debug")) {
      console.debug(this._format("debug", message, context));
    }
  }

  info(message, context = {}) {
    if (this._shouldLog("info")) {
      console.info(this._format("info", message, context));
    }
  }

  warn(message, context = {}) {
    if (this._shouldLog("warn")) {
      console.warn(this._format("warn", message, context));
    }
  }

  error(message, context = {}) {
    if (this._shouldLog("error")) {
      if (context.error instanceof Error) {
        context = {
          ...context,
          errorMessage: context.error.message,
          errorStack: context.error.stack,
          errorName: context.error.name,
        };
        delete context.error;
      }
      console.error(this._format("error", message, context));
    }
  }

  child(context = {}) {
    return new ConsoleLoggerAdapter({
      level: this.level,
      defaultContext: { ...this.defaultContext, ...context },
      json: this.json,
    });
  }
}

module.exports = ConsoleLoggerAdapter;
