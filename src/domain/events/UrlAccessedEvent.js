class UrlAccessedEvent {
  constructor({ shortCode, originalUrl, accessedAt, userAgent, ipAddress }) {
    this.eventType = "url.accessed";

    this.shortCode = shortCode;
    this.originalUrl = originalUrl;
    this.accessedAt = accessedAt || new Date().toISOString();
    this.userAgent = userAgent || null;
    this.ipAddress = ipAddress || null;
  }

  toJSON() {
    return {
      eventType: this.eventType,
      payload: {
        shortCode: this.shortCode,
        originalUrl: this.originalUrl,
        accessedAt: this.accessedAt,
        userAgent: this.userAgent,
        ipAddress: this.ipAddress,
      },
      timestamp: new Date().toISOString(),
    };
  }

  static fromJSON(json) {
    const data = typeof json === "string" ? JSON.parse(json) : json;
    return new UrlAccessedEvent({
      shortCode: data.payload.shortCode,
      originalUrl: data.payload.originalUrl,
      accessedAt: data.payload.accessedAt,
      userAgent: data.payload.userAgent,
      ipAddress: data.payload.ipAddress,
    });
  }
}

module.exports = UrlAccessedEvent;
