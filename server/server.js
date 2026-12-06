import "dotenv/config";
import express from "express";
import session from "express-session";
import MySQLStoreFactory from "express-mysql-session";
import { pool } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import path from "path";
import { fileURLToPath } from "url";
import itemRoutes from "./routes/itemRoutes.js";
import requestRoutes from "./routes/requestRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import accountRoutes from "./routes/accountRoutes.js";
import { requireAuth } from "./middleware/requireAuth.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

// ---------- Sessions (stored in MySQL) ----------
const MySQLStore = MySQLStoreFactory(session);
const sessionStore = new MySQLStore({}, pool);

app.use(
  session({
    name: "connect.sid",
    secret: process.env.SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true, // JavaScript in the browser cannot read this cookie
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production", // HTTPS only in production
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    },
  })
);

// ---------- Test routes ----------
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "CampusLoop server is running" });
});

app.get("/api/db-check", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT DATABASE() AS db");
    res.json({ status: "ok", database: rows[0].db });
  } catch (error) {
    console.error("Database check failed:", error.message);
    res.status(500).json({ status: "error", message: "Database connection failed" });
  }
});

// ---------- Real routes ----------
app.use("/api/auth", authRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/account", accountRoutes);

// Serve uploaded photos. Filenames are random, and folder listing and dotfiles are off.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(
  "/uploads",
  requireAuth,
  express.static(path.join(__dirname, "uploads"), { index: false, dotfiles: "ignore" })
);

// Unknown /api addresses get a clean JSON answer
app.use("/api", (req, res) => {
  res.status(404).json({ message: "Not found." });
});

// Last line of defence: any error nobody handled ends up here.
// The real details go to the terminal only, never to the browser.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid request body." });
  }
  console.error("Unhandled error:", err.message);
  res.status(500).json({ message: "Something went wrong. Please try again." });
});
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});