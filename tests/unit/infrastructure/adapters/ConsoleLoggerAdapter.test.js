const ConsoleLoggerAdapter = require("../../../../src/infrastructure/adapters/outbound/logging/ConsoleLoggerAdapter");

describe("ConsoleLoggerAdapter", () => {
  let logger;
  let consoleDebugSpy;
  let consoleInfoSpy;
  let consoleWarnSpy;
  let consoleErrorSpy;

  beforeEach(() => {
    consoleDebugSpy = jest.spyOn(console, "debug").mockImplementation(() => {});
    consoleInfoSpy = jest.spyOn(console, "info").mockImplementation(() => {});
    consoleWarnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    logger = new ConsoleLoggerAdapter();
  });

  afterEach(() => {
    consoleDebugSpy.mockRestore();
    consoleInfoSpy.mockRestore();
    consoleWarnSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  describe("constructor", () => {
    it("should use default level info", () => {
      expect(logger.level).toBe("info");
    });

    it("should accept custom level", () => {
      const debugLogger = new ConsoleLoggerAdapter({ level: "debug" });
      expect(debugLogger.level).toBe("debug");
    });

    it("should accept default context", () => {
      const loggerWithContext = new ConsoleLoggerAdapter({
        defaultContext: { service: "test" },
      });
      expect(loggerWithContext.defaultContext).toEqual({ service: "test" });
    });

    it("should accept json option", () => {
      const jsonLogger = new ConsoleLoggerAdapter({ json: true });
      expect(jsonLogger.json).toBe(true);
    });
  });

  describe("log levels", () => {
    it("should log debug when level is debug", () => {
      const debugLogger = new ConsoleLoggerAdapter({ level: "debug" });

      debugLogger.debug("Debug message");

      expect(consoleDebugSpy).toHaveBeenCalled();
    });

    it("should not log debug when level is info", () => {
      logger.debug("Debug message");

      expect(consoleDebugSpy).not.toHaveBeenCalled();
    });

    it("should log info when level is info", () => {
      logger.info("Info message");

      expect(consoleInfoSpy).toHaveBeenCalled();
    });

    it("should log warn when level is info", () => {
      logger.warn("Warning message");

      expect(consoleWarnSpy).toHaveBeenCalled();
    });

    it("should log error when level is info", () => {
      logger.error("Error message");

      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it("should not log info when level is warn", () => {
      const warnLogger = new ConsoleLoggerAdapter({ level: "warn" });

      warnLogger.info("Info message");

      expect(consoleInfoSpy).not.toHaveBeenCalled();
    });

    it("should not log warn when level is error", () => {
      const errorLogger = new ConsoleLoggerAdapter({ level: "error" });

      errorLogger.warn("Warning message");

      expect(consoleWarnSpy).not.toHaveBeenCalled();
    });
  });

  describe("formatting", () => {
    it("should include timestamp in log", () => {
      logger.info("Test message");

      const logCall = consoleInfoSpy.mock.calls[0][0];
      expect(logCall).toMatch(/\[\d{4}-\d{2}-\d{2}T/);
    });

    it("should include level in log", () => {
      logger.info("Test message");

      const logCall = consoleInfoSpy.mock.calls[0][0];
      expect(logCall).toContain("[INFO]");
    });

    it("should include message in log", () => {
      logger.info("Test message");

      const logCall = consoleInfoSpy.mock.calls[0][0];
      expect(logCall).toContain("Test message");
    });

    it("should include context in log", () => {
      logger.info("Test message", { userId: "123" });

      const logCall = consoleInfoSpy.mock.calls[0][0];
      expect(logCall).toContain("userId");
      expect(logCall).toContain("123");
    });

    it("should format as JSON when json option is true", () => {
      const jsonLogger = new ConsoleLoggerAdapter({ json: true });

      jsonLogger.info("Test message", { key: "value" });

      const logCall = consoleInfoSpy.mock.calls[0][0];
      const parsed = JSON.parse(logCall);

      expect(parsed.message).toBe("Test message");
      expect(parsed.level).toBe("info");
      expect(parsed.key).toBe("value");
      expect(parsed.timestamp).toBeDefined();
    });
  });

  describe("error handling", () => {
    it("should extract error information from context", () => {
      const error = new Error("Test error");

      logger.error("An error occurred", { error });

      const logCall = consoleErrorSpy.mock.calls[0][0];
      expect(logCall).toContain("Test error");
    });
  });

  describe("child logger", () => {
    it("should create child logger with merged context", () => {
      const childLogger = logger.child({ requestId: "req-123" });

      childLogger.info("Child message");

      const logCall = consoleInfoSpy.mock.calls[0][0];
      expect(logCall).toContain("requestId");
      expect(logCall).toContain("req-123");
    });

    it("should inherit parent level", () => {
      const debugLogger = new ConsoleLoggerAdapter({ level: "debug" });
      const childLogger = debugLogger.child({ requestId: "req-123" });

      expect(childLogger.level).toBe("debug");
    });

    it("should merge default context with parent", () => {
      const parentLogger = new ConsoleLoggerAdapter({
        defaultContext: { service: "parent" },
      });
      const childLogger = parentLogger.child({ component: "child" });

      childLogger.info("Test");

      const logCall = consoleInfoSpy.mock.calls[0][0];
      expect(logCall).toContain("service");
      expect(logCall).toContain("component");
    });
  });
});
