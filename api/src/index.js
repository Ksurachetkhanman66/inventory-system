import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "inventory_db",
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Health check
app.get("/health", async (_req, res) => {
  try {
    const [rows] = await pool.query("SELECT 1 AS ok");
    res.json({ status: "ok", db: rows[0].ok === 1 });
  } catch (e) {
    res.status(500).json({ status: "error", error: e.message });
  }
});

// Paginated list items: /items?page=1&limit=20&search=...
app.get("/items", async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 24));
  const offset = (page - 1) * limit;
  const search = (req.query.search || "").trim();
  let where = "";
  let args = [];
  if (search) {
    where = "WHERE sku LIKE ? OR name LIKE ?";
    args.push(`%${search}%`, `%${search}%`);
  }
  const [countRows] = await pool.query(`SELECT COUNT(*) as total FROM items ${where}`, args);
  const total = countRows[0].total;
  const [rows] = await pool.query(
    `SELECT * FROM items ${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...args, limit, offset]
  );
  res.json({ page, limit, total, items: rows });
});

// Get single item
app.get("/items/:id", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM items WHERE id = ?", [req.params.id]);
  if (!rows.length) return res.status(404).json({ message: "Item not found" });
  res.json(rows[0]);
});

// Create item
app.post("/items", async (req, res) => {
  const { sku, name, qty = 0, unit = "pcs", imageUrl = null } = req.body;
  if (!sku || !name) return res.status(400).json({ message: "sku and name are required" });
  try {
    const [r] = await pool.query(
      "INSERT INTO items (sku, name, qty, unit, image_url) VALUES (?, ?, ?, ?, ?)",
      [sku, name, qty, unit, imageUrl]
    );
    const [rows] = await pool.query("SELECT * FROM items WHERE id = ?", [r.insertId]);
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Increase stock
app.post("/items/:id/increase", async (req, res) => {
  const inc = Number(req.body.amount ?? 1);
  if (!Number.isFinite(inc) || inc <= 0) return res.status(400).json({ message: "amount must be > 0" });
  const [r] = await pool.query("UPDATE items SET qty = qty + ? WHERE id = ?", [inc, req.params.id]);
  if (r.affectedRows === 0) return res.status(404).json({ message: "Item not found" });
  const [rows] = await pool.query("SELECT * FROM items WHERE id = ?", [req.params.id]);
  res.json(rows[0]);
});

// Decrease stock (not below 0)
app.post("/items/:id/decrease", async (req, res) => {
  const dec = Number(req.body.amount ?? 1);
  if (!Number.isFinite(dec) || dec <= 0) return res.status(400).json({ message: "amount must be > 0" });
  const [rows] = await pool.query("SELECT qty FROM items WHERE id = ?", [req.params.id]);
  if (!rows.length) return res.status(404).json({ message: "Item not found" });
  const newQty = Math.max(0, rows[0].qty - dec);
  await pool.query("UPDATE items SET qty = ? WHERE id = ?", [newQty, req.params.id]);
  const [rows2] = await pool.query("SELECT * FROM items WHERE id = ?", [req.params.id]);
  res.json(rows2[0]);
});

// Update info (name, unit, imageUrl)
app.put("/items/:id", async (req, res) => {
  const { name, unit, imageUrl } = req.body;
  const [r] = await pool.query(
    "UPDATE items SET name = COALESCE(?, name), unit = COALESCE(?, unit), image_url = COALESCE(?, image_url) WHERE id = ?",
    [name ?? null, unit ?? null, imageUrl ?? null, req.params.id]
  );
  if (r.affectedRows === 0) return res.status(404).json({ message: "Item not found" });
  const [rows] = await pool.query("SELECT * FROM items WHERE id = ?", [req.params.id]);
  res.json(rows[0]);
});

// Delete
app.delete("/items/:id", async (req, res) => {
  const [r] = await pool.query("DELETE FROM items WHERE id = ?", [req.params.id]);
  if (r.affectedRows === 0) return res.status(404).json({ message: "Item not found" });
  res.status(204).send();
});

const port = Number(process.env.PORT || 5000);
app.listen(port, () => console.log(`Inventory API listening on :${port}`));
