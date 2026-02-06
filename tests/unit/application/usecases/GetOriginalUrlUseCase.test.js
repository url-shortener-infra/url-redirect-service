const GetOriginalUrlUseCase = require("../../../../src/application/usecases/GetOriginalUrlUseCase");
const { UrlExpiredError } = require("../../../../src/domain/errors");
const Url = require("../../../../src/domain/entities/Url");

describe("GetOriginalUrlUseCase", () => {
  let useCase;
  let mockUrlRepository;
  let mockCache;
  let mockEventPublisher;
  let mockLogger;

  const mockUrl = new Url({
    shortCode: "abc123",
    originalUrl: "https://example.com/long-url",
    createdAt: new Date("2024-01-01"),
    expiresAt: new Date("2030-01-01"),
    clickCount: 10,
  });

  const mockExpiredUrl = new Url({
    shortCode: "expired",
    originalUrl: "https://example.com/expired",
    createdAt: new Date("2020-01-01"),
    expiresAt: new Date("2020-06-01"),
    clickCount: 5,
  });

  beforeEach(() => {
    mockUrlRepository = {
      findByShortCode: jest.fn(),
      incrementClickCount: jest.fn().mockResolvedValue(),
    };

    mockCache = {
      get: jest.fn(),
      set: jest.fn().mockResolvedValue(),
    };

    mockEventPublisher = {
      publish: jest.fn().mockResolvedValue(),
    };

    mockLogger = {
      debug: jest.fn(),
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    };

    useCase = new GetOriginalUrlUseCase(
      mockUrlRepository,
      mockCache,
      mockEventPublisher,
      { logger: mockLogger },
    );
  });

  describe("execute", () => {
    describe("Cache HIT", () => {
      it("should return cached URL without hitting database", async () => {
        mockCache.get.mockResolvedValue("https://example.com/cached");

        const result = await useCase.execute("abc123", {});

        expect(result).toBe("https://example.com/cached");
        expect(mockCache.get).toHaveBeenCalledWith("url:abc123");
        expect(mockUrlRepository.findByShortCode).not.toHaveBeenCalled();
      });

      it("should increment clicks on cache hit", async () => {
        mockCache.get.mockResolvedValue("https://example.com/cached");

        await useCase.execute("abc123", {});

        await new Promise((resolve) => setTimeout(resolve, 10));

        expect(mockUrlRepository.incrementClickCount).toHaveBeenCalledWith(
          "abc123",
        );
      });

      it("should publish event on cache hit", async () => {
        mockCache.get.mockResolvedValue("https://example.com/cached");

        await useCase.execute("abc123", {
          userAgent: "Mozilla/5.0",
          ipAddress: "127.0.0.1",
        });

        await new Promise((resolve) => setTimeout(resolve, 10));

        expect(mockEventPublisher.publish).toHaveBeenCalledWith(
          "url.events",
          expect.objectContaining({
            shortCode: "abc123",
            originalUrl: "https://example.com/cached",
          }),
        );
      });
    });

    describe("Cache MISS", () => {
      beforeEach(() => {
        mockCache.get.mockResolvedValue(null);
      });

      it("should fetch from database and cache result", async () => {
        mockUrlRepository.findByShortCode.mockResolvedValue(mockUrl);

        const result = await useCase.execute("abc123", {});

        expect(result).toBe("https://example.com/long-url");
        expect(mockUrlRepository.findByShortCode).toHaveBeenCalledWith(
          "abc123",
        );
        expect(mockCache.set).toHaveBeenCalledWith(
          "url:abc123",
          "https://example.com/long-url",
          3600,
        );
      });

      it("should return null when URL not found", async () => {
        mockUrlRepository.findByShortCode.mockResolvedValue(null);

        const result = await useCase.execute("nonexistent", {});

        expect(result).toBeNull();
        expect(mockCache.set).not.toHaveBeenCalled();
      });

      it("should throw UrlExpiredError when URL is expired", async () => {
        mockUrlRepository.findByShortCode.mockResolvedValue(mockExpiredUrl);

        await expect(useCase.execute("expired", {})).rejects.toThrow(
          UrlExpiredError,
        );

        await expect(useCase.execute("expired", {})).rejects.toMatchObject({
          code: "URL_EXPIRED",
          statusCode: 410,
        });
      });

      it("should increment clicks on cache miss", async () => {
        mockUrlRepository.findByShortCode.mockResolvedValue(mockUrl);

        await useCase.execute("abc123", {});

        await new Promise((resolve) => setTimeout(resolve, 10));

        expect(mockUrlRepository.incrementClickCount).toHaveBeenCalledWith(
          "abc123",
        );
      });
    });

    describe("Error Handling", () => {
      it("should log error when incrementClickCount fails", async () => {
        mockCache.get.mockResolvedValue("https://example.com/cached");
        mockUrlRepository.incrementClickCount.mockRejectedValue(
          new Error("DB Error"),
        );

        await useCase.execute("abc123", {});

        await new Promise((resolve) => setTimeout(resolve, 10));

        expect(mockLogger.error).toHaveBeenCalled();
      });

      it("should log error when publish fails", async () => {
        mockCache.get.mockResolvedValue("https://example.com/cached");
        mockEventPublisher.publish.mockRejectedValue(new Error("Redis Error"));

        await useCase.execute("abc123", {});

        await new Promise((resolve) => setTimeout(resolve, 10));

        expect(mockLogger.error).toHaveBeenCalled();
      });

      it("should not fail when increment or publish fails (fire-and-forget)", async () => {
        mockCache.get.mockResolvedValue("https://example.com/cached");
        mockUrlRepository.incrementClickCount.mockRejectedValue(
          new Error("DB Error"),
        );
        mockEventPublisher.publish.mockRejectedValue(new Error("Redis Error"));

        const result = await useCase.execute("abc123", {});

        expect(result).toBe("https://example.com/cached");
      });
    });

    describe("Request Context", () => {
      it("should pass request context to event", async () => {
        mockCache.get.mockResolvedValue("https://example.com/cached");

        await useCase.execute("abc123", {
          userAgent: "Chrome/100",
          ipAddress: "192.168.1.1",
        });

        await new Promise((resolve) => setTimeout(resolve, 10));

        expect(mockEventPublisher.publish).toHaveBeenCalledWith(
          "url.events",
          expect.objectContaining({
            userAgent: "Chrome/100",
            ipAddress: "192.168.1.1",
          }),
        );
      });

      it("should handle missing request context", async () => {
        mockCache.get.mockResolvedValue("https://example.com/cached");

        await useCase.execute("abc123");

        await new Promise((resolve) => setTimeout(resolve, 10));

        expect(mockEventPublisher.publish).toHaveBeenCalledWith(
          "url.events",
          expect.objectContaining({
            userAgent: null,
            ipAddress: null,
          }),
        );
      });
    });
  });
});
