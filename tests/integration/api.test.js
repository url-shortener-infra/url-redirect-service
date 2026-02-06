const express = require("express");
const request = require("supertest");

const RedirectController = require("../../src/infrastructure/adapters/inbound/http/controllers/RedirectController");
const { UrlExpiredError } = require("../../src/domain/errors");

describe("API Integration Tests - Redirect Service", () => {
  let app;
  let mockRedirectService;

  beforeEach(() => {
    jest.clearAllMocks();

    mockRedirectService = {
      getOriginalUrl: jest.fn(),
      getUrlStats: jest.fn(),
    };

    const redirectController = new RedirectController(mockRedirectService);

    app = express();
    app.use(express.json());

    app.get("/health", (req, res) => {
      res
        .status(200)
        .json({ status: "healthy", service: "url-redirect-service" });
    });

    app.get("/stats/:shortCode", (req, res) =>
      redirectController.getStats(req, res),
    );
    app.get("/:shortCode", (req, res) => redirectController.redirect(req, res));
  });

  describe("GET /:shortCode (Redirect)", () => {
    it("should redirect with 302 when URL exists", async () => {
      mockRedirectService.getOriginalUrl.mockResolvedValue(
        "https://example.com",
      );

      const response = await request(app).get("/abc123");

      expect(response.status).toBe(302);
      expect(response.headers.location).toBe("https://example.com");
    });

    it("should return 404 when URL does not exist", async () => {
      mockRedirectService.getOriginalUrl.mockResolvedValue(null);

      const response = await request(app).get("/nonexistent");

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it("should return 410 when URL is expired", async () => {
      mockRedirectService.getOriginalUrl.mockRejectedValue(
        new UrlExpiredError("expired"),
      );

      const response = await request(app).get("/expired");

      expect(response.status).toBe(410);
      expect(response.body.code).toBe("URL_EXPIRED");
    });

    it("should return 500 in case of internal error", async () => {
      mockRedirectService.getOriginalUrl.mockRejectedValue(
        new Error("Database connection error"),
      );

      const response = await request(app).get("/error");

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
    });

    it("should pass request context to service", async () => {
      mockRedirectService.getOriginalUrl.mockResolvedValue(
        "https://example.com",
      );

      await request(app).get("/abc123").set("User-Agent", "TestBrowser/1.0");

      expect(mockRedirectService.getOriginalUrl).toHaveBeenCalledWith(
        "abc123",
        expect.objectContaining({ userAgent: "TestBrowser/1.0" }),
      );
    });
  });

  describe("GET /stats/:shortCode", () => {
    it("should return statistics when URL exists", async () => {
      const stats = {
        shortCode: "abc123",
        originalUrl: "https://example.com",
        clickCount: 42,
        createdAt: new Date().toISOString(),
        expiresAt: null,
        isExpired: false,
      };

      mockRedirectService.getUrlStats.mockResolvedValue(stats);

      const response = await request(app).get("/stats/abc123");

      expect(response.status).toBe(200);
      expect(response.body.data.clickCount).toBe(42);
    });
  });

  describe("GET /health", () => {
    it("should return healthy status", async () => {
      const response = await request(app).get("/health");
      expect(response.status).toBe(200);
      expect(response.body.status).toBe("healthy");
    });
  });
});
