import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../services/api.js";

function formatTime(value) {
  return new Date(value).toLocaleString([], {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Chat() {
  const { requestId } = useParams();
  const { student } = useAuth();

  const [chat, setChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get(`/chat/${requestId}/messages`);
      setChat(data.chat);
      setMessages(data.messages);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  // Load now, then check for new messages every 3 seconds
  useEffect(() => {
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, [load]);

  // Scroll to the newest message when the count changes
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleSend(e) {
    e.preventDefault();
    if (!text.trim()) return;

    setSending(true);
    try {
      await api.post(`/chat/${requestId}/messages`, { body: text });
      setText("");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  if (loading) return <p className="muted">Loading chat...</p>;

  if (!chat) {
    return (
      <div className="empty">
        <div className="empty-icon">💬</div>
        <h3>{error || "Chat not available."}</h3>
        <Link to="/profile" className="btn btn-outline">Back to profile</Link>
      </div>
    );
  }

  return (
    <div className="chat-page">
      <Link to="/profile" className="back-link">← Back to profile</Link>
      <h1>{chat.title}</h1>
      <p className="muted">Chatting with {chat.otherName}</p>

      {error && <div className="form-error">{error}</div>}

      <div className="chat-box">
        {messages.length === 0 && (
          <p className="muted chat-empty">
            No messages yet. Say hello and agree on a time and place to meet on campus.
          </p>
        )}

        {messages.map((m) => {
          const mine = m.senderId === student.id;
          return (
            <div key={m.id} className={"bubble-row" + (mine ? " mine" : "")}>
              <div className={"bubble" + (mine ? " bubble-mine" : "")}>
                <div className="bubble-name">{mine ? "You" : m.senderName}</div>
                <div className="bubble-text">{m.body}</div>
                <div className="bubble-time">{formatTime(m.createdAt)}</div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {chat.canSend ? (
        <form className="chat-form" onSubmit={handleSend}>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a message..."
            maxLength={1000}
            aria-label="Message"
          />
          <button type="submit" className="btn btn-primary" disabled={sending}>
            Send
          </button>
        </form>
      ) : (
        <div className="notice">This chat is closed. You can still read the old messages.</div>
      )}
    </div>
  );
}

export default Chat;