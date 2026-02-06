const RedisEventPublisher = require("../../../../src/infrastructure/adapters/outbound/messaging/RedisEventPublisher");

jest.mock("ioredis", () => {
  return jest.fn().mockImplementation(() => ({
    on: jest.fn(),
    xadd: jest.fn(),
    quit: jest.fn(),
  }));
});

describe("RedisEventPublisher", () => {
  let publisher;
  let originalInstance;

  beforeEach(() => {
    originalInstance = RedisEventPublisher.instance;
    RedisEventPublisher.instance = null;

    publisher = new RedisEventPublisher();
  });

  afterEach(() => {
    RedisEventPublisher.instance = originalInstance;
  });

  describe("constructor", () => {
    it("should create instance as singleton", () => {
      const instance1 = new RedisEventPublisher();
      const instance2 = new RedisEventPublisher();

      expect(instance1).toBe(instance2);
    });

    it("should initialize with default values", () => {
      expect(publisher.client).toBeNull();
      expect(publisher.isConnected).toBe(false);
      expect(publisher.maxStreamLength).toBe(10000);
    });
  });

  describe("getInstance", () => {
    it("should return singleton instance", () => {
      const instance1 = RedisEventPublisher.getInstance();
      const instance2 = RedisEventPublisher.getInstance();

      expect(instance1).toBe(instance2);
    });
  });

  describe("publish", () => {
    it("should return null when not connected", async () => {
      const consoleWarnSpy = jest
        .spyOn(console, "warn")
        .mockImplementation(() => {});

      const result = await publisher.publish("url.events", {
        shortCode: "abc123",
      });

      expect(result).toBeNull();
      expect(consoleWarnSpy).toHaveBeenCalled();
      consoleWarnSpy.mockRestore();
    });

    it("should publish event when connected", async () => {
      publisher.isConnected = true;
      publisher.client = {
        xadd: jest.fn().mockResolvedValue("1234567890-0"),
      };

      const consoleLogSpy = jest
        .spyOn(console, "log")
        .mockImplementation(() => {});

      const event = {
        toJSON: () => ({
          eventType: "url.accessed",
          shortCode: "abc123",
          originalUrl: "https://example.com",
          accessedAt: "2024-01-01T00:00:00.000Z",
          userAgent: "Mozilla/5.0",
          ipAddress: "127.0.0.1",
        }),
      };

      const result = await publisher.publish("url.events", event);

      expect(result).toBe("1234567890-0");
      expect(publisher.client.xadd).toHaveBeenCalledWith(
        "url.events",
        "MAXLEN",
        "~",
        10000,
        "*",
        "eventType",
        "url.accessed",
        "shortCode",
        "abc123",
        "originalUrl",
        "https://example.com",
        "accessedAt",
        "2024-01-01T00:00:00.000Z",
        "userAgent",
        "Mozilla/5.0",
        "ipAddress",
        "127.0.0.1",
        "payload",
        expect.any(String),
      );

      consoleLogSpy.mockRestore();
    });

    it("should handle plain object events", async () => {
      publisher.isConnected = true;
      publisher.client = {
        xadd: jest.fn().mockResolvedValue("1234567890-0"),
      };

      const consoleLogSpy = jest
        .spyOn(console, "log")
        .mockImplementation(() => {});

      const event = {
        shortCode: "abc123",
        originalUrl: "https://example.com",
      };

      const result = await publisher.publish("url.events", event);

      expect(result).toBe("1234567890-0");
      consoleLogSpy.mockRestore();
    });

    it("should return null on error", async () => {
      publisher.isConnected = true;
      publisher.client = {
        xadd: jest.fn().mockRejectedValue(new Error("Redis error")),
      };

      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

      const result = await publisher.publish("url.events", {
        shortCode: "abc",
      });

      expect(result).toBeNull();
      expect(consoleErrorSpy).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });
  });

  describe("disconnect", () => {
    it("should disconnect when connected", async () => {
      publisher.isConnected = true;
      publisher.client = {
        quit: jest.fn().mockResolvedValue(),
      };

      const consoleLogSpy = jest
        .spyOn(console, "log")
        .mockImplementation(() => {});

      await publisher.disconnect();

      expect(publisher.client.quit).toHaveBeenCalled();
      expect(publisher.isConnected).toBe(false);
      consoleLogSpy.mockRestore();
    });

    it("should do nothing when not connected", async () => {
      publisher.isConnected = false;
      publisher.client = null;

      await publisher.disconnect();

      expect(publisher.isConnected).toBe(false);
    });
  });
});
