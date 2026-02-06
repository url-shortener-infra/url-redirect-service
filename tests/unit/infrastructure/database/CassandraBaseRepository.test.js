const CassandraBaseRepository = require("../../../../src/infrastructure/database/cassandra/CassandraBaseRepository");

describe("CassandraBaseRepository", () => {
  let mockDatabase;
  let mockClient;
  let repository;

  beforeEach(() => {
    mockClient = {
      execute: jest.fn(),
      batch: jest.fn(),
    };

    mockDatabase = {
      getClient: jest.fn().mockReturnValue(mockClient),
    };

    repository = new CassandraBaseRepository(mockDatabase, "test_table");
  });

  describe("constructor", () => {
    it("should throw error if database is not provided", () => {
      expect(() => new CassandraBaseRepository(null, "test_table")).toThrow(
        "Database instance is required",
      );
    });

    it("should throw error if tableName is not provided", () => {
      expect(() => new CassandraBaseRepository(mockDatabase, null)).toThrow(
        "Table name is required",
      );
    });

    it("should create instance with logger option", () => {
      const logger = { warn: jest.fn(), error: jest.fn() };
      const repo = new CassandraBaseRepository(mockDatabase, "test_table", {
        logger,
      });
      expect(repo.logger).toBe(logger);
    });
  });

  describe("client getter", () => {
    it("should return the database client", () => {
      const client = repository.client;
      expect(mockDatabase.getClient).toHaveBeenCalled();
      expect(client).toBe(mockClient);
    });
  });

  describe("parseJsonSafe", () => {
    it("should parse valid JSON string", () => {
      const result = repository.parseJsonSafe('{"key": "value"}');
      expect(result).toEqual({ key: "value" });
    });

    it("should return fallback for invalid JSON", () => {
      const result = repository.parseJsonSafe("invalid json");
      expect(result).toEqual({});
    });

    it("should return custom fallback for invalid JSON", () => {
      const fallback = { default: true };
      const result = repository.parseJsonSafe("invalid json", fallback);
      expect(result).toEqual(fallback);
    });

    it("should return fallback for null payload", () => {
      const result = repository.parseJsonSafe(null);
      expect(result).toEqual({});
    });

    it("should return fallback for undefined payload", () => {
      const result = repository.parseJsonSafe(undefined);
      expect(result).toEqual({});
    });

    it("should return object if payload is already an object", () => {
      const obj = { already: "parsed" };
      const result = repository.parseJsonSafe(obj);
      expect(result).toBe(obj);
    });

    it("should use logger.warn if logger is provided", () => {
      const logger = { warn: jest.fn() };
      const repo = new CassandraBaseRepository(mockDatabase, "test_table", {
        logger,
      });

      repo.parseJsonSafe("invalid json");

      expect(logger.warn).toHaveBeenCalled();
    });

    it("should use console.warn if no logger provided", () => {
      const consoleWarnSpy = jest
        .spyOn(console, "warn")
        .mockImplementation(() => {});

      repository.parseJsonSafe("invalid json");

      expect(consoleWarnSpy).toHaveBeenCalled();
      consoleWarnSpy.mockRestore();
    });
  });

  describe("execute", () => {
    it("should execute query with prepared statement by default", async () => {
      mockClient.execute.mockResolvedValue({ rows: [] });

      await repository.execute("SELECT * FROM test_table");

      expect(mockClient.execute).toHaveBeenCalledWith(
        "SELECT * FROM test_table",
        [],
        { prepare: true },
      );
    });

    it("should pass parameters to query", async () => {
      mockClient.execute.mockResolvedValue({ rows: [] });

      await repository.execute("SELECT * FROM test_table WHERE id = ?", [
        "123",
      ]);

      expect(mockClient.execute).toHaveBeenCalledWith(
        "SELECT * FROM test_table WHERE id = ?",
        ["123"],
        { prepare: true },
      );
    });

    it("should merge custom options with defaults", async () => {
      mockClient.execute.mockResolvedValue({ rows: [] });

      await repository.execute("SELECT * FROM test_table", [], {
        fetchSize: 100,
      });

      expect(mockClient.execute).toHaveBeenCalledWith(
        "SELECT * FROM test_table",
        [],
        { prepare: true, fetchSize: 100 },
      );
    });
  });

  describe("findOne", () => {
    it("should return first row when found", async () => {
      const mockRow = { id: "123", name: "test" };
      mockClient.execute.mockResolvedValue({
        rowLength: 1,
        first: () => mockRow,
      });

      const result = await repository.findOne({ id: "123" });

      expect(result).toEqual(mockRow);
      expect(mockClient.execute).toHaveBeenCalledWith(
        "SELECT * FROM test_table WHERE id = ? LIMIT 1",
        ["123"],
        { prepare: true },
      );
    });

    it("should return null when not found", async () => {
      mockClient.execute.mockResolvedValue({
        rowLength: 0,
        first: () => null,
      });

      const result = await repository.findOne({ id: "nonexistent" });

      expect(result).toBeNull();
    });

    it("should select specific fields", async () => {
      mockClient.execute.mockResolvedValue({
        rowLength: 1,
        first: () => ({ id: "123" }),
      });

      await repository.findOne({ id: "123" }, ["id", "name"]);

      expect(mockClient.execute).toHaveBeenCalledWith(
        "SELECT id, name FROM test_table WHERE id = ? LIMIT 1",
        ["123"],
        { prepare: true },
      );
    });

    it("should handle multiple conditions", async () => {
      mockClient.execute.mockResolvedValue({
        rowLength: 1,
        first: () => ({}),
      });

      await repository.findOne({ id: "123", status: "active" });

      expect(mockClient.execute).toHaveBeenCalledWith(
        "SELECT * FROM test_table WHERE id = ? AND status = ? LIMIT 1",
        ["123", "active"],
        { prepare: true },
      );
    });
  });

  describe("findMany", () => {
    it("should return all matching rows", async () => {
      const mockRows = [{ id: "1" }, { id: "2" }];
      mockClient.execute.mockResolvedValue({ rows: mockRows });

      const result = await repository.findMany({ status: "active" });

      expect(result).toEqual(mockRows);
    });

    it("should apply limit option", async () => {
      mockClient.execute.mockResolvedValue({ rows: [] });

      await repository.findMany({ status: "active" }, ["*"], { limit: 10 });

      expect(mockClient.execute).toHaveBeenCalledWith(
        "SELECT * FROM test_table WHERE status = ? LIMIT 10",
        ["active"],
        { prepare: true },
      );
    });

    it("should apply ALLOW FILTERING option", async () => {
      mockClient.execute.mockResolvedValue({ rows: [] });

      await repository.findMany({ status: "active" }, ["*"], {
        allowFiltering: true,
      });

      expect(mockClient.execute).toHaveBeenCalledWith(
        "SELECT * FROM test_table WHERE status = ? ALLOW FILTERING",
        ["active"],
        { prepare: true },
      );
    });
  });

  describe("incrementCounter", () => {
    it("should increment counter by 1 by default", async () => {
      mockClient.execute.mockResolvedValue({});

      await repository.incrementCounter({ id: "123" }, "click_count");

      expect(mockClient.execute).toHaveBeenCalledWith(
        "UPDATE test_table SET click_count = click_count + ? WHERE id = ?",
        [1, "123"],
        { prepare: true },
      );
    });

    it("should increment counter by custom value", async () => {
      mockClient.execute.mockResolvedValue({});

      await repository.incrementCounter({ id: "123" }, "click_count", 5);

      expect(mockClient.execute).toHaveBeenCalledWith(
        "UPDATE test_table SET click_count = click_count + ? WHERE id = ?",
        [5, "123"],
        { prepare: true },
      );
    });
  });

  describe("insert", () => {
    it("should insert data correctly", async () => {
      mockClient.execute.mockResolvedValue({});

      await repository.insert({ id: "123", name: "test" });

      expect(mockClient.execute).toHaveBeenCalledWith(
        "INSERT INTO test_table (id, name) VALUES (?, ?)",
        ["123", "test"],
        { prepare: true },
      );
    });

    it("should add IF NOT EXISTS when option is set", async () => {
      mockClient.execute.mockResolvedValue({});

      await repository.insert({ id: "123" }, { ifNotExists: true });

      expect(mockClient.execute).toHaveBeenCalledWith(
        "INSERT INTO test_table (id) VALUES (?) IF NOT EXISTS",
        ["123"],
        { prepare: true },
      );
    });

    it("should add TTL when option is set", async () => {
      mockClient.execute.mockResolvedValue({});

      await repository.insert({ id: "123" }, { ttl: 3600 });

      expect(mockClient.execute).toHaveBeenCalledWith(
        "INSERT INTO test_table (id) VALUES (?) USING TTL 3600",
        ["123"],
        { prepare: true },
      );
    });
  });

  describe("update", () => {
    it("should update data correctly", async () => {
      mockClient.execute.mockResolvedValue({});

      await repository.update({ id: "123" }, { name: "updated" });

      expect(mockClient.execute).toHaveBeenCalledWith(
        "UPDATE test_table SET name = ? WHERE id = ?",
        ["updated", "123"],
        { prepare: true },
      );
    });
  });

  describe("delete", () => {
    it("should delete record correctly", async () => {
      mockClient.execute.mockResolvedValue({});

      await repository.delete({ id: "123" });

      expect(mockClient.execute).toHaveBeenCalledWith(
        "DELETE FROM test_table WHERE id = ?",
        ["123"],
        { prepare: true },
      );
    });
  });

  describe("exists", () => {
    it("should return true when record exists", async () => {
      mockClient.execute.mockResolvedValue({
        rowLength: 1,
        first: () => ({}),
      });

      const result = await repository.exists({ id: "123" });

      expect(result).toBe(true);
    });

    it("should return false when record does not exist", async () => {
      mockClient.execute.mockResolvedValue({
        rowLength: 0,
        first: () => null,
      });

      const result = await repository.exists({ id: "nonexistent" });

      expect(result).toBe(false);
    });
  });

  describe("count", () => {
    it("should return count value", async () => {
      mockClient.execute.mockResolvedValue({
        rowLength: 1,
        first: () => ({ count: 42 }),
      });

      const result = await repository.count({ status: "active" });

      expect(result).toBe(42);
    });

    it("should return 0 when no results", async () => {
      mockClient.execute.mockResolvedValue({
        rowLength: 0,
      });

      const result = await repository.count({ status: "inactive" });

      expect(result).toBe(0);
    });
  });

  describe("batch", () => {
    it("should execute batch queries with prepared statements", async () => {
      mockClient.batch.mockResolvedValue({});

      const queries = [
        { query: "INSERT INTO test (id) VALUES (?)", params: ["1"] },
        { query: "INSERT INTO test (id) VALUES (?)", params: ["2"] },
      ];

      await repository.batch(queries);

      expect(mockClient.batch).toHaveBeenCalledWith(queries, { prepare: true });
    });
  });
});
