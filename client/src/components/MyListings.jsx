import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api.js";

const STATUS_TEXT = {
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
  lent: "Lent out",
  unlisted: "Unlisted",
};

function MyListings() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await api.get("/items/mine");
      setItems(data.items);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(id, action) {
    setError("");
    try {
      await api.post(`/items/${id}/${action}`, {});
    } catch (err) {
      setError(err.message);
    }
    load();
  }

  return (
    <>
      <h2 className="section-title">My listings</h2>
      {error && <div className="form-error">{error}</div>}
      <div className="panel">
        {loading && <p className="muted">Loading your listings...</p>}
        {!loading && items.length === 0 && (
          <p className="muted">You haven't listed anything yet. Tap the + button to start.</p>
        )}
        {items.map((item) => (
          <div className="request-row" key={item.id}>
            <img src={item.imageUrl} alt="" className="request-img" />
            <div className="request-info">
              <Link to={`/items/${item.id}`} className="request-title">
                {item.title}
              </Link>
              <p className="muted small">
                {item.transactionType === "sell" ? `₹${item.price}` : item.borrowTerms}
              </p>
              <span className={`status status-${item.status}`}>{STATUS_TEXT[item.status]}</span>
            </div>
            <div className="request-actions">
              {(item.status === "available" || item.status === "unlisted") && (
                <Link to={`/items/${item.id}/edit`} className="btn btn-outline btn-small">
                  Edit
                </Link>
              )}
              {item.status === "available" && (
                <button className="btn btn-outline btn-small" onClick={() => act(item.id, "unlist")}>
                  Unlist
                </button>
              )}
              {(item.status === "unlisted" || item.status === "lent") && (
                <button className="btn btn-primary btn-small" onClick={() => act(item.id, "relist")}>
                  Relist
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default MyListings;