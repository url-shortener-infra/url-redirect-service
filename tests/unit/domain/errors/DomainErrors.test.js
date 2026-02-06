const {
  DomainError,
  UrlNotFoundError,
  UrlExpiredError,
  ValidationError,
} = require("../../../../src/domain/errors");

describe("Domain Errors", () => {
  describe("DomainError", () => {
    it("should create error with default values", () => {
      const error = new DomainError("Something went wrong");

      expect(error.message).toBe("Something went wrong");
      expect(error.code).toBe("DOMAIN_ERROR");
      expect(error.statusCode).toBe(500);
      expect(error.name).toBe("DomainError");
      expect(error.timestamp).toBeDefined();
    });

    it("should create error with custom values", () => {
      const error = new DomainError("Custom error", "CUSTOM_CODE", 400);

      expect(error.code).toBe("CUSTOM_CODE");
      expect(error.statusCode).toBe(400);
    });

    it("should convert to JSON correctly", () => {
      const error = new DomainError("Test error", "TEST", 404);
      const json = error.toJSON();

      expect(json).toMatchObject({
        name: "DomainError",
        message: "Test error",
        code: "TEST",
        statusCode: 404,
      });
      expect(json.timestamp).toBeDefined();
    });

    it("should be instance of Error", () => {
      const error = new DomainError("Test");

      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(DomainError);
    });
  });

  describe("UrlNotFoundError", () => {
    it("should create error with shortCode", () => {
      const error = new UrlNotFoundError("abc123");

      expect(error.message).toBe("URL not found: abc123");
      expect(error.code).toBe("URL_NOT_FOUND");
      expect(error.statusCode).toBe(404);
      expect(error.shortCode).toBe("abc123");
    });

    it("should convert to JSON with shortCode", () => {
      const error = new UrlNotFoundError("xyz789");
      const json = error.toJSON();

      expect(json.shortCode).toBe("xyz789");
      expect(json.code).toBe("URL_NOT_FOUND");
    });

    it("should be instance of DomainError", () => {
      const error = new UrlNotFoundError("abc");

      expect(error).toBeInstanceOf(DomainError);
      expect(error).toBeInstanceOf(UrlNotFoundError);
    });
  });

  describe("UrlExpiredError", () => {
    it("should create error with shortCode", () => {
      const error = new UrlExpiredError("abc123");

      expect(error.message).toBe("URL expired: abc123");
      expect(error.code).toBe("URL_EXPIRED");
      expect(error.statusCode).toBe(410);
      expect(error.shortCode).toBe("abc123");
      expect(error.expiredAt).toBeNull();
    });

    it("should create error with expiredAt date", () => {
      const expiredDate = new Date("2024-01-01");
      const error = new UrlExpiredError("abc123", expiredDate);

      expect(error.expiredAt).toEqual(expiredDate);
    });

    it("should convert to JSON with expiredAt", () => {
      const expiredDate = new Date("2024-01-01");
      const error = new UrlExpiredError("xyz789", expiredDate);
      const json = error.toJSON();

      expect(json.shortCode).toBe("xyz789");
      expect(json.expiredAt).toEqual(expiredDate);
      expect(json.code).toBe("URL_EXPIRED");
    });
  });

  describe("ValidationError", () => {
    it("should create error with errors array", () => {
      const errors = ["Field A is required", "Field B is invalid"];
      const error = new ValidationError(errors, "User");

      expect(error.message).toBe("Validation failed for User");
      expect(error.code).toBe("VALIDATION_ERROR");
      expect(error.statusCode).toBe(400);
      expect(error.errors).toEqual(errors);
      expect(error.entity).toBe("User");
    });

    it("should have default entity name", () => {
      const error = new ValidationError(["error"]);

      expect(error.entity).toBe("Entity");
    });

    it("should convert to JSON with errors array", () => {
      const errors = ["Error 1", "Error 2"];
      const error = new ValidationError(errors, "Url");
      const json = error.toJSON();

      expect(json.errors).toEqual(errors);
      expect(json.entity).toBe("Url");
    });

    describe("fromValidationResult", () => {
      it("should return null for valid result", () => {
        const result = ValidationError.fromValidationResult(
          { valid: true, errors: [] },
          "Test"
        );

        expect(result).toBeNull();
      });

      it("should create error for invalid result", () => {
        const result = ValidationError.fromValidationResult(
          { valid: false, errors: ["Invalid field"] },
          "Test"
        );

        expect(result).toBeInstanceOf(ValidationError);
        expect(result.errors).toEqual(["Invalid field"]);
        expect(result.entity).toBe("Test");
      });
    });
  });
});
