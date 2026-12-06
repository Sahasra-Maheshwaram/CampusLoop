import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../services/api.js";
import { CATEGORY_LABELS } from "../components/ItemCard.jsx";

const CONDITION_LABELS = {
  new: "New",
  like_new: "Like new",
  good: "Good",
  fair: "Fair",
};

const STATUS_LABELS = {
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
  lent: "Lent out",
  unlisted: "Not listed",
};

function ItemDetails() {
  const { id } = useParams();
  const { student } = useAuth();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [requesting, setRequesting] = useState(false);
  const [requestMessage, setRequestMessage] = useState("");
  const [requestError, setRequestError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    api
      .get(`/items/${id}`)
      .then((data) => setItem(data.item))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleRequest() {
    setRequesting(true);
    setRequestError("");
    try {
      await api.post("/requests", { itemId: item.id });
      setRequestMessage("Request sent! The seller will see it in their profile.");
    } catch (err) {
      setRequestError(err.message);
    } finally {
      setRequesting(false);
    }
  }

  if (loading) return <p className="muted">Loading item...</p>;

  if (error) {
    return (
      <div className="empty">
        <div className="empty-icon">🔍</div>
        <h3>{error}</h3>
        <Link to="/home" className="btn btn-outline">Back to marketplace</Link>
      </div>
    );
  }

  const isSell = item.transactionType === "sell";
  const isOwner = item.seller.id === student.id;
  const isAvailable = item.status === "available";

  return (
    <div className="details">
      <Link to="/home" className="back-link">← Back to marketplace</Link>

      <div className="details-grid">
        <img src={item.imageUrl} alt={item.title} className="details-img" />

        <div className="panel details-info">
          <span className={isSell ? "tag" : "tag tag-orange"}>
            {isSell ? "For sale" : "For borrowing"}
          </span>
          <h1>{item.title}</h1>

          <p className="details-price">
            {isSell ? `₹${item.price}` : item.borrowTerms}
          </p>

          <p>{item.description}</p>

          <dl className="details-list">
            <dt>Category</dt>
            <dd>{CATEGORY_LABELS[item.category]}</dd>
            <dt>Condition</dt>
            <dd>{CONDITION_LABELS[item.condition]}</dd>
            <dt>Status</dt>
            <dd>{STATUS_LABELS[item.status]}</dd>
            {item.availabilityInfo && (
              <>
                <dt>Availability</dt>
                <dd>{item.availabilityInfo}</dd>
              </>
            )}
            <dt>Seller</dt>
            <dd>{item.seller.fullName}</dd>
          </dl>

          {isOwner ? (
            <div className="notice">This is your listing, so you can't request it.</div>
          ) : !isAvailable ? (
            <div className="notice">This item is no longer available.</div>
          ) : (
            <>
              {requestError && <div className="form-error">{requestError}</div>}
              {requestMessage ? (
                <div className="notice">{requestMessage}</div>
              ) : (
                <button
                  className="btn btn-primary btn-block"
                  onClick={handleRequest}
                  disabled={requesting}
                >
                  {requesting ? "Sending..." : "Request item"}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default ItemDetails;