const QueryBuilder = require("../../../../src/infrastructure/database/cassandra/QueryBuilder");

describe("QueryBuilder", () => {
  describe("SELECT queries", () => {
    it("should build simple SELECT query", () => {
      const { query, params } = QueryBuilder.select("users").build();

      expect(query).toBe("SELECT * FROM users");
      expect(params).toEqual([]);
    });

    it("should build SELECT with specific columns", () => {
      const { query } = QueryBuilder.select("users")
        .columns(["id", "name", "email"])
        .build();

      expect(query).toBe("SELECT id, name, email FROM users");
    });

    it("should build SELECT with WHERE clause", () => {
      const { query, params } = QueryBuilder.select("users")
        .where({ id: "123" })
        .build();

      expect(query).toBe("SELECT * FROM users WHERE id = ?");
      expect(params).toEqual(["123"]);
    });

    it("should build SELECT with multiple WHERE conditions", () => {
      const { query, params } = QueryBuilder.select("users")
        .where({ id: "123", status: "active" })
        .build();

      expect(query).toBe("SELECT * FROM users WHERE id = ? AND status = ?");
      expect(params).toEqual(["123", "active"]);
    });

    it("should build SELECT with LIMIT", () => {
      const { query } = QueryBuilder.select("users").limit(10).build();

      expect(query).toBe("SELECT * FROM users LIMIT 10");
    });

    it("should build SELECT with ALLOW FILTERING", () => {
      const { query } = QueryBuilder.select("users")
        .where({ status: "active" })
        .allowFiltering()
        .build();

      expect(query).toBe(
        "SELECT * FROM users WHERE status = ? ALLOW FILTERING",
      );
    });

    it("should build complete SELECT query", () => {
      const { query, params } = QueryBuilder.select("urls")
        .columns(["short_code", "original_url"])
        .where({ short_code: "abc123" })
        .limit(1)
        .build();

      expect(query).toBe(
        "SELECT short_code, original_url FROM urls WHERE short_code = ? LIMIT 1",
      );
      expect(params).toEqual(["abc123"]);
    });
  });

  describe("INSERT queries", () => {
    it("should build INSERT query", () => {
      const { query, params } = QueryBuilder.insert("users")
        .values({ id: "123", name: "John" })
        .build();

      expect(query).toBe("INSERT INTO users (id, name) VALUES (?, ?)");
      expect(params).toEqual(["123", "John"]);
    });

    it("should build INSERT with IF NOT EXISTS", () => {
      const { query } = QueryBuilder.insert("users")
        .values({ id: "123" })
        .ifNotExists()
        .build();

      expect(query).toBe("INSERT INTO users (id) VALUES (?) IF NOT EXISTS");
    });

    it("should build INSERT with TTL", () => {
      const { query } = QueryBuilder.insert("sessions")
        .values({ id: "123" })
        .ttl(3600)
        .build();

      expect(query).toBe("INSERT INTO sessions (id) VALUES (?) USING TTL 3600");
    });

    it("should build INSERT with IF NOT EXISTS and TTL", () => {
      const { query } = QueryBuilder.insert("users")
        .values({ id: "123" })
        .ifNotExists()
        .ttl(86400)
        .build();

      expect(query).toBe(
        "INSERT INTO users (id) VALUES (?) IF NOT EXISTS USING TTL 86400",
      );
    });
  });

  describe("UPDATE queries", () => {
    it("should build UPDATE query", () => {
      const { query, params } = QueryBuilder.update("users")
        .values({ name: "Jane" })
        .where({ id: "123" })
        .build();

      expect(query).toBe("UPDATE users SET name = ? WHERE id = ?");
      expect(params).toEqual(["Jane", "123"]);
    });

    it("should build UPDATE with multiple SET values", () => {
      const { query, params } = QueryBuilder.update("users")
        .values({ name: "Jane", email: "jane@example.com" })
        .where({ id: "123" })
        .build();

      expect(query).toBe("UPDATE users SET name = ?, email = ? WHERE id = ?");
      expect(params).toEqual(["Jane", "jane@example.com", "123"]);
    });

    it("should build counter increment UPDATE", () => {
      const { query, params } = QueryBuilder.update("url_clicks")
        .incrementCounter("click_count", 1)
        .where({ short_code: "abc123" })
        .build();

      expect(query).toBe(
        "UPDATE url_clicks SET click_count = click_count + ? WHERE short_code = ?",
      );
      expect(params).toEqual([1, "abc123"]);
    });

    it("should build counter increment with custom value", () => {
      const { query, params } = QueryBuilder.update("stats")
        .incrementCounter("views", 5)
        .where({ id: "123" })
        .build();

      expect(query).toBe("UPDATE stats SET views = views + ? WHERE id = ?");
      expect(params).toEqual([5, "123"]);
    });
  });

  describe("DELETE queries", () => {
    it("should build DELETE query", () => {
      const { query, params } = QueryBuilder.delete("users")
        .where({ id: "123" })
        .build();

      expect(query).toBe("DELETE FROM users WHERE id = ?");
      expect(params).toEqual(["123"]);
    });

    it("should build DELETE with multiple conditions", () => {
      const { query, params } = QueryBuilder.delete("sessions")
        .where({ user_id: "123", session_id: "abc" })
        .build();

      expect(query).toBe(
        "DELETE FROM sessions WHERE user_id = ? AND session_id = ?",
      );
      expect(params).toEqual(["123", "abc"]);
    });
  });

  describe("toSQL helper", () => {
    it("should return only the query string", () => {
      const sql = QueryBuilder.select("users").where({ id: "123" }).toSQL();

      expect(sql).toBe("SELECT * FROM users WHERE id = ?");
    });
  });

  describe("error handling", () => {
    it("should throw error for unknown operation", () => {
      const builder = new QueryBuilder();

      expect(() => builder.build()).toThrow("Unknown operation");
    });
  });

  describe("fluent interface", () => {
    it("should support method chaining", () => {
      const builder = QueryBuilder.select("users")
        .columns(["id", "name"])
        .where({ status: "active" })
        .limit(10)
        .allowFiltering();

      expect(builder).toBeInstanceOf(QueryBuilder);

      const { query } = builder.build();
      expect(query).toContain("SELECT id, name FROM users");
      expect(query).toContain("WHERE status = ?");
      expect(query).toContain("LIMIT 10");
      expect(query).toContain("ALLOW FILTERING");
    });
  });
});
