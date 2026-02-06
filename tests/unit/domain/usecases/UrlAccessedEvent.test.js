const UrlAccessedEvent = require("../../../../src/domain/events/UrlAccessedEvent");

describe("UrlAccessedEvent", () => {
  describe("constructor", () => {
    it("should create event with all fields", () => {
      const event = new UrlAccessedEvent({
        shortCode: "abc123",
        originalUrl: "https://example.com",
        accessedAt: "2024-01-01T00:00:00.000Z",
        userAgent: "Mozilla/5.0",
        ipAddress: "192.168.1.1",
      });

      expect(event.eventType).toBe("url.accessed");
      expect(event.shortCode).toBe("abc123");
      expect(event.originalUrl).toBe("https://example.com");
      expect(event.accessedAt).toBe("2024-01-01T00:00:00.000Z");
      expect(event.userAgent).toBe("Mozilla/5.0");
      expect(event.ipAddress).toBe("192.168.1.1");
    });

    it("should use default values when not provided", () => {
      const event = new UrlAccessedEvent({
        shortCode: "abc123",
        originalUrl: "https://example.com",
      });

      expect(event.accessedAt).toBeDefined();
      expect(event.userAgent).toBeNull();
      expect(event.ipAddress).toBeNull();
    });
  });

  describe("toJSON", () => {
    it("should return object with correct structure", () => {
      const event = new UrlAccessedEvent({
        shortCode: "abc123",
        originalUrl: "https://example.com",
        accessedAt: "2024-01-01T00:00:00.000Z",
        userAgent: "Mozilla/5.0",
        ipAddress: "192.168.1.1",
      });

      const json = event.toJSON();
      expect(json.eventType).toBe("url.accessed");
      expect(json.payload).toBeDefined();
      expect(json.payload.shortCode).toBe("abc123");
      expect(json.timestamp).toBeDefined();
    });
  });

  describe("fromJSON", () => {
    it("should create event from JSON object", () => {
      const json = {
        eventType: "url.accessed",
        payload: {
          shortCode: "abc123",
          originalUrl: "https://example.com",
          accessedAt: "2024-01-01T00:00:00.000Z",
          userAgent: "Mozilla/5.0",
          ipAddress: "192.168.1.1",
        },
        timestamp: "2024-01-01T00:00:00.000Z",
      };

      const event = UrlAccessedEvent.fromJSON(json);

      expect(event.shortCode).toBe("abc123");
      expect(event.userAgent).toBe("Mozilla/5.0");
    });

    it("should create event from JSON string", () => {
      const jsonString = JSON.stringify({
        eventType: "url.accessed",
        payload: {
          shortCode: "abc123",
          originalUrl: "https://example.com",
        },
      });

      const event = UrlAccessedEvent.fromJSON(jsonString);
      expect(event.shortCode).toBe("abc123");
    });
  });

  describe("roundtrip", () => {
    it("should maintain data after toJSON and fromJSON", () => {
      const original = new UrlAccessedEvent({
        shortCode: "abc123",
        originalUrl: "https://example.com",
        accessedAt: "2024-01-01T00:00:00.000Z",
        userAgent: "Mozilla/5.0",
        ipAddress: "192.168.1.1",
      });

      const json = original.toJSON();
      const restored = UrlAccessedEvent.fromJSON(json);

      expect(restored.shortCode).toBe(original.shortCode);
      expect(restored.originalUrl).toBe(original.originalUrl);
      expect(restored.accessedAt).toBe(original.accessedAt);
      expect(restored.userAgent).toBe(original.userAgent);
      expect(restored.ipAddress).toBe(original.ipAddress);
    });
  });
});
