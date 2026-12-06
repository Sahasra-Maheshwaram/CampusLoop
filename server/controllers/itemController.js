import fs from "fs";
import path from "path";
import { pool } from "../config/db.js";
import { UPLOAD_DIR } from "../middleware/upload.js";

const CATEGORIES = ["books", "calculators", "lab_equipment", "stationery", "accessories", "electronics", "other"];
const CONDITIONS = ["new", "like_new", "good", "fair"];
const TYPES = ["sell", "borrow"];

// Shape one database row into what the frontend receives
function formatItem(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    condition: row.item_condition,
    transactionType: row.transaction_type,
    price: row.price === null ? null : Number(row.price),
    borrowTerms: row.borrow_terms,
    availabilityInfo: row.availability_info,
    imageUrl: `/uploads/${row.image_filename}`,
    status: row.status,
    createdAt: row.created_at,
    seller: { id: row.seller_id, fullName: row.seller_name },
  };
}

function deleteUploadedFile(file) {
  if (file) fs.unlink(path.join(UPLOAD_DIR, file.filename), () => {});
}

const SELECT_ITEM = `
  SELECT i.*, s.full_name AS seller_name
  FROM items i
  JOIN students s ON s.id = i.seller_id
`;

// ---------- Create a listing ----------
export async function createItem(req, res) {
  try {
    const { title, description, category, condition, transactionType, price, borrowTerms, availabilityInfo } = req.body;

    let problem = null;
    if (!req.file) problem = "Please upload a photo of the item.";
    else if (!title || !title.trim()) problem = "Item name is required.";
    else if (!description || !description.trim()) problem = "Description is required.";
    else if (!CATEGORIES.includes(category)) problem = "Please choose a valid category.";
    else if (!CONDITIONS.includes(condition)) problem = "Please choose a valid condition.";
    else if (!TYPES.includes(transactionType)) problem = "Please choose sell or borrow.";
    else if (transactionType === "sell" && !(Number(price) > 0)) problem = "Please enter a price greater than 0.";
    else if (transactionType === "borrow" && (!borrowTerms || !borrowTerms.trim())) problem = "Please enter the borrowing terms.";

    if (problem) {
      deleteUploadedFile(req.file); // don't keep a photo for a rejected listing
      return res.status(400).json({ message: problem });
    }

    const [result] = await pool.query(
      `INSERT INTO items
        (seller_id, title, description, category, item_condition, transaction_type,
         price, borrow_terms, availability_info, image_filename)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.session.studentId,
        title.trim(),
        description.trim(),
        category,
        condition,
        transactionType,
        transactionType === "sell" ? Number(price) : null,
        transactionType === "borrow" ? borrowTerms.trim() : null,
        availabilityInfo ? availabilityInfo.trim() : null,
        req.file.filename,
      ]
    );

    res.status(201).json({ id: result.insertId });
  } catch (error) {
    deleteUploadedFile(req.file);
    console.error("Create item error:", error.message);
    res.status(500).json({ message: "Could not save the listing. Please try again." });
  }
}

// ---------- List available items (search + filters) ----------
export async function listItems(req, res) {
  try {
    const { q, category, type, minPrice, maxPrice } = req.query;

    const conditions = ["i.status = 'available'"];
    const values = [];

    if (q && q.trim()) {
      conditions.push("(i.title LIKE ? OR i.description LIKE ?)");
      values.push(`%${q.trim()}%`, `%${q.trim()}%`);
    }
    if (CATEGORIES.includes(category)) {
      conditions.push("i.category = ?");
      values.push(category);
    }
    if (TYPES.includes(type)) {
      conditions.push("i.transaction_type = ?");
      values.push(type);
    }
    if (minPrice !== undefined && minPrice !== "" && !Number.isNaN(Number(minPrice))) {
      conditions.push("i.price >= ?");
      values.push(Number(minPrice));
    }
    if (maxPrice !== undefined && maxPrice !== "" && !Number.isNaN(Number(maxPrice))) {
      conditions.push("i.price <= ?");
      values.push(Number(maxPrice));
    }

    const [rows] = await pool.query(
      `${SELECT_ITEM} WHERE ${conditions.join(" AND ")} ORDER BY i.created_at DESC`,
      values
    );

    res.json({ items: rows.map(formatItem) });
  } catch (error) {
    console.error("List items error:", error.message);
    res.status(500).json({ message: "Could not load items." });
  }
}

// ---------- Get one item ----------
export async function getItem(req, res) {
  try {
    const [rows] = await pool.query(`${SELECT_ITEM} WHERE i.id = ?`, [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Item not found." });
    }
    res.json({ item: formatItem(rows[0]) });
  } catch (error) {
    console.error("Get item error:", error.message);
    res.status(500).json({ message: "Could not load the item." });
  }
}