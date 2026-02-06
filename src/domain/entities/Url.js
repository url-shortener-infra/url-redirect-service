class Url {
  constructor({ shortCode, originalUrl, createdAt, expiresAt, clickCount }) {
    this.shortCode = shortCode;
    this.originalUrl = originalUrl;
    this.createdAt = createdAt || new Date();

    this.expiresAt = expiresAt || null;

    this.clickCount = clickCount || 0;
  }

  isExpired() {
    if (!this.expiresAt) return false;
    return new Date() > new Date(this.expiresAt);
  }

  toJSON() {
    return {
      shortCode: this.shortCode,
      originalUrl: this.originalUrl,
      createdAt: this.createdAt,
      expiresAt: this.expiresAt,
      clickCount: this.clickCount,
    };
  }
}

module.exports = Url;
