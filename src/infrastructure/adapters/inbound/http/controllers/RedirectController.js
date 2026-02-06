const {
  DomainError,
  UrlExpiredError,
} = require("../../../../../domain/errors");

class RedirectController {
  /**
   * @param {Object} redirectService
   * @param {Object} [options]
   * @param {Object} [options.logger]
   */
  constructor(redirectService, options = {}) {
    this.redirectService = redirectService;
    this.logger = options.logger || console;
  }

  /**
   * Redireciona para a URL original
   * GET /:shortCode
   */
  async redirect(req, res) {
    try {
      const { shortCode } = req.params;

      const requestContext = {
        userAgent: req.headers["user-agent"] || null,
        ipAddress: req.ip || req.connection?.remoteAddress || null,
      };

      const originalUrl = await this.redirectService.getOriginalUrl(
        shortCode,
        requestContext,
      );

      if (!originalUrl) {
        return res.status(404).json({
          success: false,
          error: "URL not found",
          code: "URL_NOT_FOUND",
        });
      }

      return res.redirect(302, originalUrl);
    } catch (error) {
      return this._handleError(error, res, "Redirect error");
    }
  }

  /**
   * Retorna estatísticas da URL
   * GET /stats/:shortCode
   */
  async getStats(req, res) {
    try {
      const { shortCode } = req.params;

      const stats = await this.redirectService.getUrlStats(shortCode);

      if (!stats) {
        return res.status(404).json({
          success: false,
          error: "URL not found",
          code: "URL_NOT_FOUND",
        });
      }

      return res.status(200).json({
        success: true,
        data: stats,
      });
    } catch (error) {
      return this._handleError(error, res, "Error fetching statistics");
    }
  }

  /**
   * @private
   */
  _handleError(error, res, context) {
    if (error instanceof UrlExpiredError) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message,
        code: error.code,
      });
    }

    if (error instanceof DomainError) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message,
        code: error.code,
      });
    }

    this.logger.error?.(`${context}`, { error }) ||
      console.error(`${context}:`, error.message);

    return res.status(500).json({
      success: false,
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  }
}

module.exports = RedirectController;
