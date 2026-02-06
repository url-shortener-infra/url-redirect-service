const UrlSchema = {
  tableName: "urls",

  columns: {
    SHORT_CODE: "short_code",
    ORIGINAL_URL: "original_url",
    CREATED_AT: "created_at",
    EXPIRES_AT: "expires_at",
  },

  primaryKey: ["short_code"],

  selectFields: ["short_code", "original_url", "created_at", "expires_at"],

  validators: {
    shortCode: (value) => {
      if (!value || typeof value !== "string") {
        return { valid: false, error: "short_code is required" };
      }
      if (value.length < 3 || value.length > 20) {
        return { valid: false, error: "short_code must be 3-20 characters" };
      }
      return { valid: true };
    },

    originalUrl: (value) => {
      if (!value || typeof value !== "string") {
        return { valid: false, error: "original_url is required" };
      }
      try {
        new URL(value);
        return { valid: true };
      } catch {
        return { valid: false, error: "original_url must be a valid URL" };
      }
    },
  },

  /**
   * @param {Object} data
   * @returns {{ valid: boolean, errors: string[] }}
   */
  validate(data) {
    const errors = [];

    const shortCodeResult = this.validators.shortCode(
      data.shortCode || data.short_code,
    );
    if (!shortCodeResult.valid) {
      errors.push(shortCodeResult.error);
    }

    const urlResult = this.validators.originalUrl(
      data.originalUrl || data.original_url,
    );
    if (!urlResult.valid) {
      errors.push(urlResult.error);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  },
};

module.exports = Object.freeze(UrlSchema);
