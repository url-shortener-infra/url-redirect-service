const express = require("express");

function createRedirectRoutes(redirectController) {
  const router = express.Router();

  router.get("/health", (req, res) => {
    res
      .status(200)
      .json({ status: "healthy", service: "url-redirect-service" });
  });

  router.get("/stats/:shortCode", (req, res) =>
    redirectController.getStats(req, res),
  );

  router.get("/:shortCode", (req, res) =>
    redirectController.redirect(req, res),
  );

  return router;
}

module.exports = createRedirectRoutes;
