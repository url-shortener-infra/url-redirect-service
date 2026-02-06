const {
  UrlDataMapper,
} = require("../../../../src/infrastructure/database/cassandra/mappers");
const Url = require("../../../../src/domain/entities/Url");

describe("UrlDataMapper", () => {
  const mockRow = {
    short_code: "abc123",
    original_url: "https://example.com/long-url",
    created_at: new Date("2024-01-01"),
    expires_at: new Date("2025-01-01"),
  };

  describe("toDomain", () => {
    it("should convert database row to Url entity", () => {
      const result = UrlDataMapper.toDomain(mockRow, 42);

      expect(result).toBeInstanceOf(Url);
      expect(result.shortCode).toBe("abc123");
      expect(result.originalUrl).toBe("https://example.com/long-url");
      expect(result.createdAt).toEqual(new Date("2024-01-01"));
      expect(result.expiresAt).toEqual(new Date("2025-01-01"));
      expect(result.clickCount).toBe(42);
    });

    it("should use default clickCount of 0", () => {
      const result = UrlDataMapper.toDomain(mockRow);

      expect(result.clickCount).toBe(0);
    });

    it("should return null for null row", () => {
      const result = UrlDataMapper.toDomain(null);

      expect(result).toBeNull();
    });

    it("should return null for undefined row", () => {
      const result = UrlDataMapper.toDomain(undefined);

      expect(result).toBeNull();
    });
  });

  describe("toPersistence", () => {
    it("should convert Url entity to database format", () => {
      const entity = new Url({
        shortCode: "abc123",
        originalUrl: "https://example.com",
        createdAt: new Date("2024-01-01"),
        expiresAt: new Date("2025-01-01"),
      });

      const result = UrlDataMapper.toPersistence(entity);

      expect(result).toEqual({
        short_code: "abc123",
        original_url: "https://example.com",
        created_at: new Date("2024-01-01"),
        expires_at: new Date("2025-01-01"),
      });
    });

    it("should add default createdAt if not provided", () => {
      const entity = new Url({
        shortCode: "abc123",
        originalUrl: "https://example.com",
        createdAt: null,
      });

      const result = UrlDataMapper.toPersistence(entity);

      expect(result.created_at).toBeInstanceOf(Date);
    });

    it("should return null for null entity", () => {
      const result = UrlDataMapper.toPersistence(null);

      expect(result).toBeNull();
    });
  });

  describe("toDomainMany", () => {
    it("should convert multiple rows to entities", () => {
      const rows = [
        { ...mockRow, short_code: "abc123" },
        { ...mockRow, short_code: "def456" },
      ];

      const clickCounts = new Map([
        ["abc123", 10],
        ["def456", 20],
      ]);

      const result = UrlDataMapper.toDomainMany(rows, clickCounts);

      expect(result).toHaveLength(2);
      expect(result[0]).toBeInstanceOf(Url);
      expect(result[0].shortCode).toBe("abc123");
      expect(result[0].clickCount).toBe(10);
      expect(result[1].shortCode).toBe("def456");
      expect(result[1].clickCount).toBe(20);
    });

    it("should use 0 for missing click counts", () => {
      const rows = [mockRow];
      const clickCounts = new Map();

      const result = UrlDataMapper.toDomainMany(rows, clickCounts);

      expect(result[0].clickCount).toBe(0);
    });

    it("should return empty array for null input", () => {
      const result = UrlDataMapper.toDomainMany(null);

      expect(result).toEqual([]);
    });

    it("should return empty array for non-array input", () => {
      const result = UrlDataMapper.toDomainMany("not an array");

      expect(result).toEqual([]);
    });
  });

  describe("extractFields", () => {
    it("should extract specific fields from row", () => {
      const result = UrlDataMapper.extractFields(mockRow, [
        "short_code",
        "original_url",
      ]);

      expect(result).toEqual({
        short_code: "abc123",
        original_url: "https://example.com/long-url",
      });
    });

    it("should ignore missing fields", () => {
      const result = UrlDataMapper.extractFields(mockRow, [
        "short_code",
        "nonexistent_field",
      ]);

      expect(result).toEqual({
        short_code: "abc123",
      });
    });

    it("should return null for null row", () => {
      const result = UrlDataMapper.extractFields(null, ["short_code"]);

      expect(result).toBeNull();
    });
  });
});
