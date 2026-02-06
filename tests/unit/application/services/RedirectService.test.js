const RedirectService = require("../../../../src/application/services/RedirectService");
const { UrlExpiredError } = require("../../../../src/domain/errors");

describe("RedirectService", () => {
  let service;
  let mockGetOriginalUrlUseCase;
  let mockGetUrlStatsUseCase;

  beforeEach(() => {
    mockGetOriginalUrlUseCase = {
      execute: jest.fn(),
    };

    mockGetUrlStatsUseCase = {
      execute: jest.fn(),
    };

    service = new RedirectService(
      mockGetOriginalUrlUseCase,
      mockGetUrlStatsUseCase,
    );
  });

  describe("getOriginalUrl", () => {
    it("should delegate to GetOriginalUrlUseCase", async () => {
      mockGetOriginalUrlUseCase.execute.mockResolvedValue(
        "https://example.com",
      );

      const requestContext = {
        userAgent: "Mozilla/5.0",
        ipAddress: "127.0.0.1",
      };

      const result = await service.getOriginalUrl("abc123", requestContext);

      expect(result).toBe("https://example.com");
      expect(mockGetOriginalUrlUseCase.execute).toHaveBeenCalledWith(
        "abc123",
        requestContext,
      );
    });

    it("should return null when URL not found", async () => {
      mockGetOriginalUrlUseCase.execute.mockResolvedValue(null);

      const result = await service.getOriginalUrl("nonexistent");

      expect(result).toBeNull();
    });

    it("should propagate UrlExpiredError", async () => {
      mockGetOriginalUrlUseCase.execute.mockRejectedValue(
        new UrlExpiredError("expired"),
      );

      await expect(service.getOriginalUrl("expired")).rejects.toThrow(
        UrlExpiredError,
      );
    });

    it("should propagate other errors", async () => {
      mockGetOriginalUrlUseCase.execute.mockRejectedValue(
        new Error("Database connection error"),
      );

      await expect(service.getOriginalUrl("abc123")).rejects.toThrow(
        "Database connection error",
      );
    });
  });

  describe("getUrlStats", () => {
    const mockStats = {
      shortCode: "abc123",
      originalUrl: "https://example.com",
      createdAt: new Date("2024-01-01"),
      expiresAt: new Date("2030-01-01"),
      clickCount: 100,
    };

    it("should delegate to GetUrlStatsUseCase", async () => {
      mockGetUrlStatsUseCase.execute.mockResolvedValue(mockStats);

      const result = await service.getUrlStats("abc123");

      expect(result).toEqual(mockStats);
      expect(mockGetUrlStatsUseCase.execute).toHaveBeenCalledWith("abc123");
    });

    it("should return null when URL not found", async () => {
      mockGetUrlStatsUseCase.execute.mockResolvedValue(null);

      const result = await service.getUrlStats("nonexistent");

      expect(result).toBeNull();
    });

    it("should propagate errors", async () => {
      mockGetUrlStatsUseCase.execute.mockRejectedValue(
        new Error("Database error"),
      );

      await expect(service.getUrlStats("abc123")).rejects.toThrow(
        "Database error",
      );
    });
  });
});
