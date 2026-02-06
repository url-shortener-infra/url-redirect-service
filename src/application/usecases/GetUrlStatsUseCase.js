const GetUrlStatsPort = require("../../domain/ports/input/GetUrlStatsPort");

class GetUrlStatsUseCase extends GetUrlStatsPort {
  constructor(urlRepository) {
    super();
    this.urlRepository = urlRepository;
  }

  async execute(shortCode) {
    const url = await this.urlRepository.findByShortCode(shortCode);

    if (!url) {
      return null;
    }

    return {
      shortCode: url.shortCode,
      originalUrl: url.originalUrl,
      clickCount: url.clickCount,
      createdAt: url.createdAt,
      expiresAt: url.expiresAt,
      isExpired: url.isExpired(),
    };
  }
}

module.exports = GetUrlStatsUseCase;
