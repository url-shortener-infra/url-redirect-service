const Url = require("../../../../src/domain/entities/Url");

describe("Url Model", () => {
  describe("constructor", () => {
    it("should create a URL with all fields", () => {
      const url = new Url({
        shortCode: "abc123",
        originalUrl: "https://example.com",
        createdAt: new Date("2024-01-01"),
        expiresAt: new Date("2024-12-31"),
        clickCount: 5,
      });

      expect(url.shortCode).toBe("abc123");
      expect(url.originalUrl).toBe("https://example.com");
      expect(url.clickCount).toBe(5);
    });

    it("should use default values when not provided", () => {
      const url = new Url({
        shortCode: "abc123",
        originalUrl: "https://example.com",
      });

      expect(url.createdAt).toBeInstanceOf(Date);
      expect(url.expiresAt).toBeNull();
      expect(url.clickCount).toBe(0);
    });
  });

  describe("isExpired", () => {
    it("should return false when there is no expiration date", () => {
      const url = new Url({
        shortCode: "abc123",
        originalUrl: "https://example.com",
      });

      expect(url.isExpired()).toBe(false);
    });

    it("should return false when expiration date is in the future", () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1);

      const url = new Url({
        shortCode: "abc123",
        originalUrl: "https://example.com",
        expiresAt: futureDate,
      });

      expect(url.isExpired()).toBe(false);
    });

    it("should return true when expiration date has passed", () => {
      const pastDate = new Date("2020-01-01");

      const url = new Url({
        shortCode: "abc123",
        originalUrl: "https://example.com",
        expiresAt: pastDate,
      });

      expect(url.isExpired()).toBe(true);
    });
  });

  describe("toJSON", () => {
    it("should return object with all fields", () => {
      const createdAt = new Date("2024-01-01");
      const expiresAt = new Date("2024-12-31");

      const url = new Url({
        shortCode: "abc123",
        originalUrl: "https://example.com",
        createdAt,
        expiresAt,
        clickCount: 10,
      });

      const json = url.toJSON();

      expect(json).toEqual({
        shortCode: "abc123",
        originalUrl: "https://example.com",
        createdAt,
        expiresAt,
        clickCount: 10,
      });
    });
  });
});
