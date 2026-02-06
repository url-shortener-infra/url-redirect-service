const {
  UrlSchema,
  UrlClickSchema,
} = require("../../../../src/infrastructure/database/cassandra/schemas");

describe("UrlSchema", () => {
  describe("structure", () => {
    it("should have correct table name", () => {
      expect(UrlSchema.tableName).toBe("urls");
    });

    it("should have correct column definitions", () => {
      expect(UrlSchema.columns).toEqual({
        SHORT_CODE: "short_code",
        ORIGINAL_URL: "original_url",
        CREATED_AT: "created_at",
        EXPIRES_AT: "expires_at",
      });
    });

    it("should have correct primary key", () => {
      expect(UrlSchema.primaryKey).toEqual(["short_code"]);
    });

    it("should have correct select fields", () => {
      expect(UrlSchema.selectFields).toEqual([
        "short_code",
        "original_url",
        "created_at",
        "expires_at",
      ]);
    });

    it("should be frozen (immutable)", () => {
      UrlSchema.tableName = "other_table";
      expect(UrlSchema.tableName).toBe("urls");
    });
  });

  describe("validators", () => {
    describe("shortCode", () => {
      it("should return valid for valid short code", () => {
        const result = UrlSchema.validators.shortCode("abc123");
        expect(result.valid).toBe(true);
      });

      it("should return invalid for empty string", () => {
        const result = UrlSchema.validators.shortCode("");
        expect(result.valid).toBe(false);
        expect(result.error).toContain("required");
      });

      it("should return invalid for null", () => {
        const result = UrlSchema.validators.shortCode(null);
        expect(result.valid).toBe(false);
      });

      it("should return invalid for too short code", () => {
        const result = UrlSchema.validators.shortCode("ab");
        expect(result.valid).toBe(false);
        expect(result.error).toContain("3-20");
      });

      it("should return invalid for too long code", () => {
        const result = UrlSchema.validators.shortCode("a".repeat(21));
        expect(result.valid).toBe(false);
        expect(result.error).toContain("3-20");
      });

      it("should accept code at minimum length", () => {
        const result = UrlSchema.validators.shortCode("abc");
        expect(result.valid).toBe(true);
      });

      it("should accept code at maximum length", () => {
        const result = UrlSchema.validators.shortCode("a".repeat(20));
        expect(result.valid).toBe(true);
      });
    });

    describe("originalUrl", () => {
      it("should return valid for valid URL", () => {
        const result = UrlSchema.validators.originalUrl("https://example.com");
        expect(result.valid).toBe(true);
      });

      it("should return valid for URL with path", () => {
        const result = UrlSchema.validators.originalUrl(
          "https://example.com/path/to/page",
        );
        expect(result.valid).toBe(true);
      });

      it("should return valid for URL with query params", () => {
        const result = UrlSchema.validators.originalUrl(
          "https://example.com?foo=bar",
        );
        expect(result.valid).toBe(true);
      });

      it("should return invalid for empty string", () => {
        const result = UrlSchema.validators.originalUrl("");
        expect(result.valid).toBe(false);
        expect(result.error).toContain("required");
      });

      it("should return invalid for null", () => {
        const result = UrlSchema.validators.originalUrl(null);
        expect(result.valid).toBe(false);
      });

      it("should return invalid for invalid URL", () => {
        const result = UrlSchema.validators.originalUrl("not-a-valid-url");
        expect(result.valid).toBe(false);
        expect(result.error).toContain("valid URL");
      });

      it("should return invalid for URL without protocol", () => {
        const result = UrlSchema.validators.originalUrl("example.com");
        expect(result.valid).toBe(false);
      });
    });
  });

  describe("validate", () => {
    it("should return valid for correct data", () => {
      const result = UrlSchema.validate({
        shortCode: "abc123",
        originalUrl: "https://example.com",
      });

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("should return valid using snake_case keys", () => {
      const result = UrlSchema.validate({
        short_code: "abc123",
        original_url: "https://example.com",
      });

      expect(result.valid).toBe(true);
    });

    it("should return errors for invalid short code", () => {
      const result = UrlSchema.validate({
        shortCode: "ab",
        originalUrl: "https://example.com",
      });

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it("should return errors for invalid URL", () => {
      const result = UrlSchema.validate({
        shortCode: "abc123",
        originalUrl: "invalid",
      });

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it("should return multiple errors", () => {
      const result = UrlSchema.validate({
        shortCode: "ab",
        originalUrl: "invalid",
      });

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBe(2);
    });
  });
});

describe("UrlClickSchema", () => {
  describe("structure", () => {
    it("should have correct table name", () => {
      expect(UrlClickSchema.tableName).toBe("url_clicks");
    });

    it("should have correct column definitions", () => {
      expect(UrlClickSchema.columns).toEqual({
        SHORT_CODE: "short_code",
        CLICK_COUNT: "click_count",
      });
    });

    it("should have correct primary key", () => {
      expect(UrlClickSchema.primaryKey).toEqual(["short_code"]);
    });

    it("should have correct select fields", () => {
      expect(UrlClickSchema.selectFields).toEqual([
        "short_code",
        "click_count",
      ]);
    });

    it("should be frozen (immutable)", () => {
      UrlClickSchema.tableName = "other_table";
      expect(UrlClickSchema.tableName).toBe("url_clicks");
    });
  });
});
