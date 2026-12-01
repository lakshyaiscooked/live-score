const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../backend/.env"), quiet: true });

const app = require("../backend/src/app");
const { connectToDatabase } = require("../backend/src/db");

module.exports = async function handler(req, res) {
  const rawUrl = req.url || "/";
  const parsedUrl = new URL(rawUrl, "http://localhost");
  let pathname = parsedUrl.pathname;

  // Vercel catch-all routes can expose the matched path as a query parameter.
  if (pathname === "/" && req.query && req.query.path) {
    const route = Array.isArray(req.query.path) ? req.query.path.join("/") : req.query.path;
    pathname = `/api/${route}`;
    parsedUrl.searchParams.delete("path");
  } else if (pathname !== "/api" && !pathname.startsWith("/api/")) {
    pathname = `/api${pathname === "/" ? "" : pathname}`;
  }
  req.url = `${pathname}${parsedUrl.search}`;

  const missing = ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"].filter((key) => !process.env[key]);
  if (missing.length) {
    return res.status(500).json({ message: `Missing server configuration: ${missing.join(", ")}` });
  }

  try {
    if (pathname !== "/api/health" && pathname !== "/api") await connectToDatabase();
    return app(req, res);
  } catch (error) {
    console.error("API request could not connect to the database:", error.name);
    return res.status(503).json({ message: "Database connection unavailable" });
  }
};
