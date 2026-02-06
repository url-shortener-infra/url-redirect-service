const RedirectController = require("../../../../src/infrastructure/adapters/inbound/http/controllers/RedirectController");
const { UrlExpiredError } = require("../../../../src/domain/errors");

describe("RedirectController", () => {
  let controller;
  let mockRedirectService;
  let mockReq;
  let mockRes;

  beforeEach(() => {
    mockRedirectService = {
      getOriginalUrl: jest.fn(),
      getUrlStats: jest.fn(),
    };

    controller = new RedirectController(mockRedirectService);

    mockReq = {
      params: {},
      headers: {},
      ip: "127.0.0.1",
    };

    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      redirect: jest.fn().mockReturnThis(),
    };
  });

  describe("redirect", () => {
    it("should redirect when URL is found", async () => {
      mockReq.params.shortCode = "abc123";
      mockRedirectService.getOriginalUrl.mockResolvedValue(
        "https://example.com",
      );

      await controller.redirect(mockReq, mockRes);

      expect(mockRes.redirect).toHaveBeenCalledWith(302, "https://example.com");
    });

    it("should return 404 when URL is not found", async () => {
      mockReq.params.shortCode = "nonexistent";
      mockRedirectService.getOriginalUrl.mockResolvedValue(null);

      await controller.redirect(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(404);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: "URL not found",
        code: "URL_NOT_FOUND",
      });
    });

    it("should return 410 when URL is expired", async () => {
      mockReq.params.shortCode = "expired";
      mockRedirectService.getOriginalUrl.mockRejectedValue(
        new UrlExpiredError("expired"),
      );

      await controller.redirect(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(410);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: "URL expired: expired",
        code: "URL_EXPIRED",
      });
    });

    it("should return 500 for internal error", async () => {
      mockReq.params.shortCode = "abc123";
      mockRedirectService.getOriginalUrl.mockRejectedValue(
        new Error("Database error"),
      );

      await controller.redirect(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: "Internal server error",
        code: "INTERNAL_ERROR",
      });
    });

    it("should pass request context to service", async () => {
      mockReq.params.shortCode = "abc123";
      mockReq.headers["user-agent"] = "Mozilla/5.0";
      mockReq.ip = "192.168.1.1";
      mockRedirectService.getOriginalUrl.mockResolvedValue(
        "https://example.com",
      );

      await controller.redirect(mockReq, mockRes);

      expect(mockRedirectService.getOriginalUrl).toHaveBeenCalledWith(
        "abc123",
        expect.objectContaining({
          userAgent: "Mozilla/5.0",
          ipAddress: "192.168.1.1",
        }),
      );
    });
  });

  describe("getStats", () => {
    it("should return statistics when URL is found", async () => {
      mockReq.params.shortCode = "abc123";
      const mockStats = {
        shortCode: "abc123",
        originalUrl: "https://example.com",
        clickCount: 10,
        createdAt: new Date(),
        expiresAt: null,
        isExpired: false,
      };
      mockRedirectService.getUrlStats.mockResolvedValue(mockStats);

      await controller.getStats(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: mockStats,
      });
    });

    it("should return 404 when URL is not found", async () => {
      mockReq.params.shortCode = "nonexistent";
      mockRedirectService.getUrlStats.mockResolvedValue(null);

      await controller.getStats(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(404);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: "URL not found",
        code: "URL_NOT_FOUND",
      });
    });
  });
});
