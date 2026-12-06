import { pool } from "../config/db.js";

// Checks that this student belongs to the chat, and creates the
// conversation the first time it is opened for an accepted request.
async function openChat(requestId, studentId) {
  if (!Number.isInteger(requestId) || requestId < 1) {
    return { error: { code: 400, message: "Invalid conversation." } };
  }

  const [rows] = await pool.query(
    `SELECT r.id, r.status, r.requester_id, i.seller_id, i.title,
            rq.full_name AS requester_name, sl.full_name AS seller_name
     FROM requests r
     JOIN items i ON i.id = r.item_id
     JOIN students rq ON rq.id = r.requester_id
     JOIN students sl ON sl.id = i.seller_id
     WHERE r.id = ?`,
    [requestId]
  );
  const r = rows[0];

  // Same answer for "doesn't exist" and "not yours", so nothing is revealed
  if (!r || (r.requester_id !== studentId && r.seller_id !== studentId)) {
    return { error: { code: 404, message: "Conversation not found." } };
  }

  let [convs] = await pool.query("SELECT id FROM conversations WHERE request_id = ?", [requestId]);

  if (convs.length === 0) {
    if (r.status !== "accepted" && r.status !== "completed") {
      return { error: { code: 403, message: "Chat opens after the seller accepts the request." } };
    }
    await pool.query("INSERT IGNORE INTO conversations (request_id) VALUES (?)", [requestId]);
    [convs] = await pool.query("SELECT id FROM conversations WHERE request_id = ?", [requestId]);
  }

  return {
    chat: {
      conversationId: convs[0].id,
      title: r.title,
      otherName: studentId === r.requester_id ? r.seller_name : r.requester_name,
      status: r.status,
      canSend: r.status === "accepted",
    },
  };
}

// ---------- Load the conversation and its messages ----------
export async function getMessages(req, res) {
  try {
    const result = await openChat(Number(req.params.requestId), req.session.studentId);
    if (result.error) {
      return res.status(result.error.code).json({ message: result.error.message });
    }

    // The latest 200 messages, oldest first
    const [rows] = await pool.query(
      `SELECT * FROM (
         SELECT m.id, m.sender_id, s.full_name AS sender_name, m.body, m.created_at
         FROM messages m
         JOIN students s ON s.id = m.sender_id
         WHERE m.conversation_id = ?
         ORDER BY m.id DESC
         LIMIT 200
       ) latest
       ORDER BY id ASC`,
      [result.chat.conversationId]
    );

    res.json({
      chat: result.chat,
      messages: rows.map((m) => ({
        id: m.id,
        senderId: m.sender_id,
        senderName: m.sender_name,
        body: m.body,
        createdAt: m.created_at,
      })),
    });
  } catch (error) {
    console.error("Get messages error:", error.message);
    res.status(500).json({ message: "Could not load the chat." });
  }
}

// ---------- Send a message ----------
export async function sendMessage(req, res) {
  try {
    const result = await openChat(Number(req.params.requestId), req.session.studentId);
    if (result.error) {
      return res.status(result.error.code).json({ message: result.error.message });
    }
    if (!result.chat.canSend) {
      return res.status(409).json({ message: "This chat is closed, so new messages can't be sent." });
    }

    const body = typeof req.body.body === "string" ? req.body.body.trim() : "";
    if (!body) {
      return res.status(400).json({ message: "Message can't be empty." });
    }
    if (body.length > 1000) {
      return res.status(400).json({ message: "Message must be 1000 characters or fewer." });
    }

    const [insert] = await pool.query(
      "INSERT INTO messages (conversation_id, sender_id, body) VALUES (?, ?, ?)",
      [result.chat.conversationId, req.session.studentId, body]
    );

    res.status(201).json({ id: insert.insertId });
  } catch (error) {
    console.error("Send message error:", error.message);
    res.status(500).json({ message: "Could not send the message." });
  }
}