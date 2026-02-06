const RedisCacheAdapter = require("../../../../src/infrastructure/adapters/outbound/cache/RedisCacheAdapter");

describe("RedisCacheAdapter", () => {
  let adapter;
  let mockRedisClient;

  beforeEach(() => {
    mockRedisClient = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
    };

    adapter = new RedisCacheAdapter(mockRedisClient);
  });

  describe("constructor", () => {
    it("should create instance with redis client", () => {
      expect(adapter.redisClient).toBe(mockRedisClient);
    });
  });

  describe("get", () => {
    it("should return cached value when exists", async () => {
      mockRedisClient.get.mockResolvedValue("https://example.com");

      const result = await adapter.get("url:abc123");

      expect(result).toBe("https://example.com");
      expect(mockRedisClient.get).toHaveBeenCalledWith("url:abc123");
    });

    it("should return null when key does not exist", async () => {
      mockRedisClient.get.mockResolvedValue(null);

      const result = await adapter.get("url:nonexistent");

      expect(result).toBeNull();
    });

    it("should propagate errors", async () => {
      mockRedisClient.get.mockRejectedValue(new Error("Connection failed"));

      await expect(adapter.get("url:abc123")).rejects.toThrow(
        "Connection failed",
      );
    });
  });

  describe("set", () => {
    it("should set value with TTL", async () => {
      mockRedisClient.set.mockResolvedValue("OK");

      const result = await adapter.set(
        "url:abc123",
        "https://example.com",
        3600,
      );

      expect(result).toBe("OK");
      expect(mockRedisClient.set).toHaveBeenCalledWith(
        "url:abc123",
        "https://example.com",
        3600,
      );
    });

    it("should propagate errors", async () => {
      mockRedisClient.set.mockRejectedValue(new Error("Connection failed"));

      await expect(
        adapter.set("url:abc123", "https://example.com", 3600),
      ).rejects.toThrow("Connection failed");
    });
  });

  describe("del", () => {
    it("should delete key", async () => {
      mockRedisClient.del.mockResolvedValue(1);

      const result = await adapter.del("url:abc123");

      expect(result).toBe(1);
      expect(mockRedisClient.del).toHaveBeenCalledWith("url:abc123");
    });

    it("should return 0 when key does not exist", async () => {
      mockRedisClient.del.mockResolvedValue(0);

      const result = await adapter.del("url:nonexistent");

      expect(result).toBe(0);
    });

    it("should propagate errors", async () => {
      mockRedisClient.del.mockRejectedValue(new Error("Connection failed"));

      await expect(adapter.del("url:abc123")).rejects.toThrow(
        "Connection failed",
      );
    });
  });
});
