import { pool } from "../config/db.js";

const CATEGORIES = ["books", "calculators", "lab_equipment", "stationery", "accessories", "electronics", "other"];
const CONDITIONS = ["new", "like_new", "good", "fair"];
const TYPES = ["sell", "borrow"];

// ---------- My listings ----------
export async function getMyItems(req, res) {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM items WHERE seller_id = ? ORDER BY created_at DESC",
      [req.session.studentId]
    );
    res.json({
      items: rows.map((i) => ({
        id: i.id,
        title: i.title,
        transactionType: i.transaction_type,
        price: i.price === null ? null : Number(i.price),
        borrowTerms: i.borrow_terms,
        status: i.status,
        imageUrl: `/uploads/${i.image_filename}`,
      })),
    });
  } catch (error) {
    console.error("My items error:", error.message);
    res.status(500).json({ message: "Could not load your listings." });
  }
}

// Locks the item, checks the owner, then runs `apply`
async function changeItem(req, res, apply) {
  const itemId = Number(req.params.id);
  if (!Number.isInteger(itemId) || itemId < 1) {
    return res.status(400).json({ message: "Invalid item." });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query("SELECT * FROM items WHERE id = ? FOR UPDATE", [itemId]);
    const item = rows[0];

    if (!item) {
      await conn.rollback();
      return res.status(404).json({ message: "Item not found." });
    }
    if (item.seller_id !== req.session.studentId) {
      await conn.rollback();
      return res.status(403).json({ message: "This is not your listing." });
    }

    const result = await apply(conn, item);
    if (result.error) {
      await conn.rollback();
      return res.status(result.error.code).json({ message: result.error.message });
    }

    await conn.commit();
    res.json({ message: result.message });
  } catch (error) {
    await conn.rollback();
    console.error("Change item error:", error.message);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  } finally {
    conn.release();
  }
}

// ---------- Edit a listing ----------
export function updateItem(req, res) {
  return changeItem(req, res, async (conn, item) => {
    if (item.status !== "available" && item.status !== "unlisted") {
      return { error: { code: 409, message: "This item can't be edited right now." } };
    }

    const { title, description, category, condition, transactionType, price, borrowTerms, availabilityInfo } = req.body;

    let problem = null;
    if (!title || !String(title).trim()) problem = "Item name is required.";
    else if (!description || !String(description).trim()) problem = "Description is required.";
    else if (!CATEGORIES.includes(category)) problem = "Please choose a valid category.";
    else if (!CONDITIONS.includes(condition)) problem = "Please choose a valid condition.";
    else if (!TYPES.includes(transactionType)) problem = "Please choose sell or borrow.";
    else if (transactionType === "sell" && !(Number(price) > 0)) problem = "Please enter a price greater than 0.";
    else if (transactionType === "borrow" && (!borrowTerms || !String(borrowTerms).trim())) problem = "Please enter the borrowing terms.";
    if (problem) return { error: { code: 400, message: problem } };

    await conn.query(
      `UPDATE items SET title = ?, description = ?, category = ?, item_condition = ?,
         transaction_type = ?, price = ?, borrow_terms = ?, availability_info = ?
       WHERE id = ?`,
      [
        String(title).trim(),
        String(description).trim(),
        category,
        condition,
        transactionType,
        transactionType === "sell" ? Number(price) : null,
        transactionType === "borrow" ? String(borrowTerms).trim() : null,
        availabilityInfo ? String(availabilityInfo).trim().slice(0, 255) : null,
        item.id,
      ]
    );
    return { message: "Listing updated." };
  });
}

// ---------- Unlist ----------
export function unlistItem(req, res) {
  return changeItem(req, res, async (conn, item) => {
    if (item.status !== "available") {
      return { error: { code: 409, message: "Only available items can be unlisted." } };
    }
    await conn.query("UPDATE items SET status = 'unlisted' WHERE id = ?", [item.id]);
    // Nobody should be left waiting on an item that is off the marketplace
    await conn.query(
      "UPDATE requests SET status = 'rejected' WHERE item_id = ? AND status = 'pending'",
      [item.id]
    );
    return { message: "Item unlisted." };
  });
}

// ---------- Relist ----------
export function relistItem(req, res) {
  return changeItem(req, res, async (conn, item) => {
    if (item.status !== "unlisted" && item.status !== "lent") {
      return { error: { code: 409, message: "Only unlisted or lent items can be relisted." } };
    }
    await conn.query("UPDATE items SET status = 'available' WHERE id = ?", [item.id]);
    return { message: "Item is available again." };
  });
}