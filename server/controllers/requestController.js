import { pool } from "../config/db.js";

// ---------- Send a request ----------
export async function createRequest(req, res) {
  const itemId = Number(req.body.itemId);
  const note = req.body.note ? String(req.body.note).trim().slice(0, 255) : null;

  if (!Number.isInteger(itemId) || itemId < 1) {
    return res.status(400).json({ message: "Invalid item." });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // FOR UPDATE locks this item row, so two requests can't race each other
    const [items] = await conn.query(
      "SELECT id, seller_id, status FROM items WHERE id = ? FOR UPDATE",
      [itemId]
    );
    const item = items[0];

    if (!item) {
      await conn.rollback();
      return res.status(404).json({ message: "Item not found." });
    }
    if (item.seller_id === req.session.studentId) {
      await conn.rollback();
      return res.status(403).json({ message: "You can't request your own listing." });
    }
    if (item.status !== "available") {
      await conn.rollback();
      return res.status(409).json({ message: "This item is no longer available." });
    }

    const [result] = await conn.query(
      "INSERT INTO requests (item_id, requester_id, note) VALUES (?, ?, ?)",
      [itemId, req.session.studentId, note]
    );

    await conn.commit();
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    await conn.rollback();
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "You already have an active request for this item." });
    }
    console.error("Create request error:", error.message);
    res.status(500).json({ message: "Could not send the request. Please try again." });
  } finally {
    conn.release();
  }
}

// ---------- My requests: ones I sent and ones I received ----------
export async function getMyRequests(req, res) {
  try {
    const me = req.session.studentId;

    const [sent] = await pool.query(
      `SELECT r.id, r.status, r.note, r.created_at,
              i.id AS item_id, i.title, i.image_filename, i.transaction_type,
              s.full_name AS seller_name
       FROM requests r
       JOIN items i ON i.id = r.item_id
       JOIN students s ON s.id = i.seller_id
       WHERE r.requester_id = ?
       ORDER BY r.created_at DESC`,
      [me]
    );

    const [received] = await pool.query(
      `SELECT r.id, r.status, r.note, r.created_at,
              i.id AS item_id, i.title, i.image_filename, i.transaction_type,
              s.full_name AS requester_name
       FROM requests r
       JOIN items i ON i.id = r.item_id
       JOIN students s ON s.id = r.requester_id
       WHERE i.seller_id = ?
       ORDER BY r.created_at DESC`,
      [me]
    );

    const shape = (row, personKey, personValue) => ({
      id: row.id,
      status: row.status,
      note: row.note,
      createdAt: row.created_at,
      item: {
        id: row.item_id,
        title: row.title,
        imageUrl: `/uploads/${row.image_filename}`,
        transactionType: row.transaction_type,
      },
      [personKey]: personValue,
    });

    res.json({
      sent: sent.map((r) => shape(r, "seller", r.seller_name)),
      received: received.map((r) => shape(r, "requester", r.requester_name)),
    });
  } catch (error) {
    console.error("My requests error:", error.message);
    res.status(500).json({ message: "Could not load your requests." });
  }
}

// ---------- Shared helper for accept / reject / cancel / complete ----------
// It locks the item first, then the request (always in this order, so two
// people acting at the same moment can never deadlock or both succeed).
// `apply` returns { error: { code, message } } to refuse, or { newStatus } on success.
async function changeRequest(req, res, apply) {
  const requestId = Number(req.params.id);
  if (!Number.isInteger(requestId) || requestId < 1) {
    return res.status(400).json({ message: "Invalid request." });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [pre] = await conn.query("SELECT item_id FROM requests WHERE id = ?", [requestId]);
    if (!pre[0]) {
      await conn.rollback();
      return res.status(404).json({ message: "Request not found." });
    }

    const [items] = await conn.query(
      "SELECT id, seller_id, status, transaction_type FROM items WHERE id = ? FOR UPDATE",
      [pre[0].item_id]
    );
    const [reqs] = await conn.query(
      "SELECT id, item_id, requester_id, status FROM requests WHERE id = ? FOR UPDATE",
      [requestId]
    );

    const result = await apply(conn, items[0], reqs[0], req.session.studentId);

    if (result.error) {
      await conn.rollback();
      return res.status(result.error.code).json({ message: result.error.message });
    }

    await conn.commit();
    res.json({ status: result.newStatus });
  } catch (error) {
    await conn.rollback();
    console.error("Change request error:", error.message);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  } finally {
    conn.release();
  }
}

// ---------- Seller accepts ----------
export function acceptRequest(req, res) {
  return changeRequest(req, res, async (conn, item, request, me) => {
    if (item.seller_id !== me) {
      return { error: { code: 403, message: "Only the seller can accept this request." } };
    }
    if (request.status !== "pending") {
      return { error: { code: 409, message: "This request is no longer pending." } };
    }
    if (item.status !== "available") {
      return { error: { code: 409, message: "This item is no longer available." } };
    }

    await conn.query("UPDATE requests SET status = 'accepted' WHERE id = ?", [request.id]);
    await conn.query("UPDATE items SET status = 'reserved' WHERE id = ?", [item.id]);
    // All other waiting requests for this item are rejected automatically
    await conn.query(
      "UPDATE requests SET status = 'rejected' WHERE item_id = ? AND status = 'pending' AND id <> ?",
      [item.id, request.id]
    );
    return { newStatus: "accepted" };
  });
}

// ---------- Seller rejects ----------
export function rejectRequest(req, res) {
  return changeRequest(req, res, async (conn, item, request, me) => {
    if (item.seller_id !== me) {
      return { error: { code: 403, message: "Only the seller can reject this request." } };
    }
    if (request.status !== "pending") {
      return { error: { code: 409, message: "This request is no longer pending." } };
    }
    await conn.query("UPDATE requests SET status = 'rejected' WHERE id = ?", [request.id]);
    return { newStatus: "rejected" };
  });
}

// ---------- Requester cancels ----------
export function cancelRequest(req, res) {
  return changeRequest(req, res, async (conn, item, request, me) => {
    if (request.requester_id !== me) {
      return { error: { code: 403, message: "Only the person who sent the request can cancel it." } };
    }
    if (request.status !== "pending" && request.status !== "accepted") {
      return { error: { code: 409, message: "This request can't be cancelled any more." } };
    }

    await conn.query("UPDATE requests SET status = 'cancelled' WHERE id = ?", [request.id]);
    // Cancelling an accepted request puts the item back on the marketplace
    if (request.status === "accepted" && item.status === "reserved") {
      await conn.query("UPDATE items SET status = 'available' WHERE id = ?", [item.id]);
    }
    return { newStatus: "cancelled" };
  });
}

// ---------- Seller completes ----------
export function completeRequest(req, res) {
  return changeRequest(req, res, async (conn, item, request, me) => {
    if (item.seller_id !== me) {
      return { error: { code: 403, message: "Only the seller can complete this transaction." } };
    }
    if (request.status !== "accepted") {
      return { error: { code: 409, message: "Only an accepted request can be completed." } };
    }

    await conn.query("UPDATE requests SET status = 'completed' WHERE id = ?", [request.id]);
    // Sold items become 'sold'; borrowed items become 'lent'.
    // Neither returns to the marketplace until the owner relists it.
    const finalStatus = item.transaction_type === "sell" ? "sold" : "lent";
    await conn.query("UPDATE items SET status = ? WHERE id = ?", [finalStatus, item.id]);
    return { newStatus: "completed" };
  });
}