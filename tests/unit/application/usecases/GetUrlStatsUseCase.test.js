const GetUrlStatsUseCase = require("../../../../src/application/usecases/GetUrlStatsUseCase");
const Url = require("../../../../src/domain/entities/Url");

describe("GetUrlStatsUseCase", () => {
  let useCase;
  let mockUrlRepository;

  const mockUrl = new Url({
    shortCode: "abc123",
    originalUrl: "https://example.com/long-url",
    createdAt: new Date("2024-01-01"),
    expiresAt: new Date("2030-01-01"),
    clickCount: 42,
  });

  beforeEach(() => {
    mockUrlRepository = {
      findByShortCode: jest.fn(),
    };

    useCase = new GetUrlStatsUseCase(mockUrlRepository);
  });

  describe("execute", () => {
    it("should return URL statistics when found", async () => {
      mockUrlRepository.findByShortCode.mockResolvedValue(mockUrl);

      const result = await useCase.execute("abc123");

      expect(result).toEqual({
        shortCode: "abc123",
        originalUrl: "https://example.com/long-url",
        createdAt: mockUrl.createdAt,
        expiresAt: mockUrl.expiresAt,
        clickCount: 42,
        isExpired: false,
      });
    });

    it("should return null when URL not found", async () => {
      mockUrlRepository.findByShortCode.mockResolvedValue(null);

      const result = await useCase.execute("nonexistent");

      expect(result).toBeNull();
    });

    it("should call repository with correct shortCode", async () => {
      mockUrlRepository.findByShortCode.mockResolvedValue(mockUrl);

      await useCase.execute("abc123");

      expect(mockUrlRepository.findByShortCode).toHaveBeenCalledWith("abc123");
    });

    it("should handle URL without expiration", async () => {
      const urlNoExpiry = new Url({
        shortCode: "noexp",
        originalUrl: "https://example.com/no-expiry",
        createdAt: new Date("2024-01-01"),
        expiresAt: null,
        clickCount: 10,
      });

      mockUrlRepository.findByShortCode.mockResolvedValue(urlNoExpiry);

      const result = await useCase.execute("noexp");

      expect(result).toMatchObject({
        shortCode: "noexp",
        expiresAt: null,
        isExpired: false,
      });
    });

    it("should propagate repository errors", async () => {
      mockUrlRepository.findByShortCode.mockRejectedValue(
        new Error("Database error"),
      );

      await expect(useCase.execute("abc123")).rejects.toThrow("Database error");
    });
  });
});
