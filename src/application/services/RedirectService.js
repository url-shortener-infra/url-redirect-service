class RedirectService {
  constructor(getOriginalUrlUseCase, getUrlStatsUseCase) {
    this.getOriginalUrlUseCase = getOriginalUrlUseCase;
    this.getUrlStatsUseCase = getUrlStatsUseCase;
  }

  async getOriginalUrl(shortCode, requestContext = {}) {
    return this.getOriginalUrlUseCase.execute(shortCode, requestContext);
  }

  async getUrlStats(shortCode) {
    return this.getUrlStatsUseCase.execute(shortCode);
  }
}

module.exports = RedirectService;
