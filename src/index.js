require("dotenv").config();

const express = require("express");

const Container = require("./infrastructure/config/database/Container");

const createRedirectRoutes = require("./infrastructure/adapters/inbound/http/routes/redirectRoutes");

const app = express();
const PORT = process.env.PORT || 3002;

app.set("trust proxy", true);
app.use(express.json());

app.get("/info", (req, res) => {
  res.json({
    service: "URL Redirect Service",
    version: "1.0.0",
    architecture: "Hexagonal (Ports & Adapters)",
    endpoints: {
      redirect: "GET /:shortCode",
      stats: "GET /stats/:shortCode",
      health: "GET /health",
    },
  });
});

async function startServer() {
  try {
    const container = Container.getInstance();

    const database = container.getDatabase();
    await database.connect();

    const redisClient = container.getRedisClient();
    await redisClient.connect();

    const eventPublisher = container.getEventPublisher();
    await eventPublisher.connect();

    const redirectController = container.getRedirectController();

    const redirectRoutes = createRedirectRoutes(redirectController);
    app.use("/", redirectRoutes);

    app.listen(PORT, () => {
      console.log(`URL Redirect Service running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Error starting server:", error.message);
    process.exit(1);
  }
}

async function gracefulShutdown() {
  console.log("\nShutting down server...");

  const container = Container.getInstance();

  const eventPublisher = container.getEventPublisher();
  const redisClient = container.getRedisClient();
  const database = container.getDatabase();

  await eventPublisher.disconnect();
  await redisClient.disconnect();
  await database.disconnect();

  process.exit(0);
}

process.on("SIGINT", gracefulShutdown);
process.on("SIGTERM", gracefulShutdown);

startServer();
