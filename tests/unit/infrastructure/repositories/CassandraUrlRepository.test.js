const CassandraUrlRepository = require("../../../../src/infrastructure/repositories/CassandraUrlRepository");
const Url = require("../../../../src/domain/entities/Url");
const { ValidationError } = require("../../../../src/domain/errors");

describe("CassandraUrlRepository", () => {
  let mockDatabase;
  let mockClient;
  let repository;

  const mockUrlRow = {
    short_code: "abc123",
    original_url: "https://example.com/long-url",
    created_at: new Date("2024-01-01"),
    expires_at: new Date("2025-01-01"),
  };

  const mockClickRow = {
    click_count: 42,
  };

  beforeEach(() => {
    mockClient = {
      execute: jest.fn(),
      batch: jest.fn(),
    };

    mockDatabase = {
      getClient: jest.fn().mockReturnValue(mockClient),
    };

    repository = new CassandraUrlRepository(mockDatabase);
  });

  describe("constructor", () => {
    it("should create instance with database", () => {
      expect(repository.urlsRepo).toBeDefined();
      expect(repository.clicksRepo).toBeDefined();
    });

    it("should create instance with logger option", () => {
      const logger = { warn: jest.fn() };
      const repo = new CassandraUrlRepository(mockDatabase, { logger });
      expect(repo.logger).toBe(logger);
    });
  });

  describe("findByShortCode", () => {
    it("should return Url entity when found", async () => {
      mockClient.execute
        .mockResolvedValueOnce({
          rowLength: 1,
          first: () => mockUrlRow,
        })
        .mockResolvedValueOnce({
          rowLength: 1,
          first: () => mockClickRow,
        });

      const result = await repository.findByShortCode("abc123");

      expect(result).toBeInstanceOf(Url);
      expect(result.shortCode).toBe("abc123");
      expect(result.originalUrl).toBe("https://example.com/long-url");
      expect(result.clickCount).toBe(42);
    });

    it("should return null when URL not found", async () => {
      mockClient.execute.mockResolvedValueOnce({
        rowLength: 0,
        first: () => null,
      });

      const result = await repository.findByShortCode("nonexistent");

      expect(result).toBeNull();
    });

    it("should return 0 click count when no click record exists", async () => {
      mockClient.execute
        .mockResolvedValueOnce({
          rowLength: 1,
          first: () => mockUrlRow,
        })
        .mockResolvedValueOnce({
          rowLength: 0,
          first: () => null,
        });

      const result = await repository.findByShortCode("abc123");

      expect(result.clickCount).toBe(0);
    });

    it("should use prepared statements for all queries", async () => {
      mockClient.execute
        .mockResolvedValueOnce({
          rowLength: 1,
          first: () => mockUrlRow,
        })
        .mockResolvedValueOnce({
          rowLength: 1,
          first: () => mockClickRow,
        });

      await repository.findByShortCode("abc123");

      expect(mockClient.execute).toHaveBeenCalledTimes(2);
      mockClient.execute.mock.calls.forEach((call) => {
        expect(call[2]).toEqual({ prepare: true });
      });
    });
  });

  describe("incrementClickCount", () => {
    it("should increment click counter using QueryBuilder", async () => {
      mockClient.execute.mockResolvedValue({});

      await repository.incrementClickCount("abc123");

      expect(mockClient.execute).toHaveBeenCalledWith(
        expect.stringContaining("UPDATE url_clicks"),
        expect.arrayContaining([1, "abc123"]),
        { prepare: true },
      );
    });
  });

  describe("findOriginalUrl", () => {
    it("should return original URL when found", async () => {
      mockClient.execute.mockResolvedValue({
        rowLength: 1,
        first: () => ({ original_url: "https://example.com" }),
      });

      const result = await repository.findOriginalUrl("abc123");

      expect(result).toBe("https://example.com");
    });

    it("should return null when not found", async () => {
      mockClient.execute.mockResolvedValue({
        rowLength: 0,
        first: () => null,
      });

      const result = await repository.findOriginalUrl("nonexistent");

      expect(result).toBeNull();
    });
  });

  describe("exists", () => {
    it("should return true when URL exists", async () => {
      mockClient.execute.mockResolvedValue({
        rowLength: 1,
        first: () => ({}),
      });

      const result = await repository.exists("abc123");

      expect(result).toBe(true);
    });

    it("should return false when URL does not exist", async () => {
      mockClient.execute.mockResolvedValue({
        rowLength: 0,
        first: () => null,
      });

      const result = await repository.exists("nonexistent");

      expect(result).toBe(false);
    });
  });

  describe("getClickCount", () => {
    it("should return click count", async () => {
      mockClient.execute.mockResolvedValue({
        rowLength: 1,
        first: () => ({ click_count: 100 }),
      });

      const result = await repository.getClickCount("abc123");

      expect(result).toBe(100);
    });

    it("should return 0 when no click record", async () => {
      mockClient.execute.mockResolvedValue({
        rowLength: 0,
        first: () => null,
      });

      const result = await repository.getClickCount("abc123");

      expect(result).toBe(0);
    });
  });

  describe("save", () => {
    it("should save URL entity", async () => {
      mockClient.execute.mockResolvedValue({});

      const url = new Url({
        shortCode: "abc123",
        originalUrl: "https://example.com",
        createdAt: new Date("2024-01-01"),
        expiresAt: new Date("2025-01-01"),
      });

      const result = await repository.save(url);

      expect(result).toBe(url);
      expect(mockClient.execute).toHaveBeenCalledWith(
        expect.stringContaining("INSERT INTO urls"),
        expect.arrayContaining([url.shortCode, url.originalUrl]),
        { prepare: true },
      );
    });

    it("should throw ValidationError for invalid data", async () => {
      const invalidUrl = new Url({
        shortCode: "ab",
        originalUrl: "not-a-valid-url",
      });

      await expect(repository.save(invalidUrl)).rejects.toThrow(
        ValidationError,
      );
      await expect(repository.save(invalidUrl)).rejects.toMatchObject({
        code: "VALIDATION_ERROR",
        statusCode: 400,
      });
    });
  });

  describe("delete", () => {
    it("should delete URL", async () => {
      mockClient.execute.mockResolvedValue({});

      await repository.delete("abc123");

      expect(mockClient.execute).toHaveBeenCalledWith(
        expect.stringContaining("DELETE FROM urls"),
        ["abc123"],
        { prepare: true },
      );
    });
  });

  describe("findManyByShortCodes", () => {
    it("should return array of URL entities", async () => {
      const mockRows = [
        { ...mockUrlRow, short_code: "abc123" },
        { ...mockUrlRow, short_code: "def456" },
      ];

      mockClient.execute
        .mockResolvedValueOnce({
          rowLength: 1,
          first: () => mockRows[0],
        })
        .mockResolvedValueOnce({
          rowLength: 1,
          first: () => ({ click_count: 10 }),
        })
        .mockResolvedValueOnce({
          rowLength: 1,
          first: () => mockRows[1],
        })
        .mockResolvedValueOnce({
          rowLength: 1,
          first: () => ({ click_count: 20 }),
        });

      const result = await repository.findManyByShortCodes([
        "abc123",
        "def456",
      ]);

      expect(result).toHaveLength(2);
      expect(result[0]).toBeInstanceOf(Url);
      expect(result[1]).toBeInstanceOf(Url);
    });

    it("should filter out null results", async () => {
      mockClient.execute.mockImplementation((query, params) => {
        const shortCode = params[0];

        if (query.includes("FROM urls")) {
          if (shortCode === "abc123") {
            return Promise.resolve({
              rowLength: 1,
              first: () => mockUrlRow,
            });
          }
          return Promise.resolve({
            rowLength: 0,
            first: () => null,
          });
        }

        if (query.includes("FROM url_clicks")) {
          return Promise.resolve({
            rowLength: 1,
            first: () => mockClickRow,
          });
        }

        return Promise.resolve({ rowLength: 0 });
      });

      const result = await repository.findManyByShortCodes([
        "abc123",
        "nonexistent",
      ]);

      expect(result).toHaveLength(1);
      expect(result[0].shortCode).toBe("abc123");
    });
  });
});
