const cassandra = require("cassandra-driver");

class Database {
  constructor() {
    if (Database.instance) {
      return Database.instance;
    }

    this.client = null;
    this.isConnected = false;
    Database.instance = this;
  }

  async connect() {
    if (this.isConnected) {
      return this.client;
    }

    const contactPoints = process.env.CASSANDRA_CONTACT_POINTS?.split(",") || [
      "localhost",
    ];
    const localDataCenter = process.env.CASSANDRA_LOCAL_DC || "datacenter1";
    const keyspace = process.env.CASSANDRA_KEYSPACE || "url_shortener";

    this.client = new cassandra.Client({
      contactPoints,
      localDataCenter,
      keyspace,
      pooling: {
        coreConnectionsPerHost: {
          [cassandra.types.distance.local]: 2,
          [cassandra.types.distance.remote]: 1,
        },
      },
    });

    try {
      await this.client.connect();
      this.isConnected = true;
      console.log("Connected to Cassandra successfully");
      return this.client;
    } catch (error) {
      console.error("Error connecting to Cassandra:", error.message);
      throw error;
    }
  }

  getClient() {
    if (!this.isConnected) {
      throw new Error("Database is not connected. Call connect() first.");
    }
    return this.client;
  }

  async disconnect() {
    if (this.client && this.isConnected) {
      await this.client.shutdown();
      this.isConnected = false;
      console.log("Disconnected from Cassandra");
    }
  }

  static getInstance() {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }
}

module.exports = Database;
