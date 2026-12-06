import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../services/api.js";
import MyListings from "../components/MyListings.jsx";
import AccountSettings from "../components/AccountSettings.jsx";

const STATUS_TEXT = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  cancelled: "Cancelled",
  completed: "Completed",
};

function RequestRow({ request, who, actions }) {
  const chatOpen = request.status === "accepted" || request.status === "completed";

  return (
    <div className="request-row">
      <img src={request.item.imageUrl} alt="" className="request-img" />
      <div className="request-info">
        <Link to={`/items/${request.item.id}`} className="request-title">
          {request.item.title}
        </Link>
        <p className="muted small">{who}</p>
        <span className={`status status-${request.status}`}>
          {STATUS_TEXT[request.status]}
        </span>
      </div>
      <div className="request-actions">
        {chatOpen && (
          <Link to={`/chat/${request.id}`} className="btn btn-outline btn-small">
            Open chat
          </Link>
        )}
        {actions}
      </div>
    </div>
  );
}

function Profile() {
  const { student, logout } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState({ sent: [], received: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const result = await api.get("/requests/mine");
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(requestId, action) {
    setError("");
    try {
      await api.post(`/requests/${requestId}/${action}`, {});
    } catch (err) {
      setError(err.message);
    }
    load(); // always refresh, so the screen matches the database
  }

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <div>
      <h1>My profile</h1>

      <div className="panel">
        <p><strong>Name:</strong> {student.fullName}</p>
        <p><strong>Roll number:</strong> {student.rollNumber}</p>
        <p><strong>Email:</strong> {student.email}</p>
        <button className="btn btn-outline" onClick={handleLogout}>
          Log out
        </button>
      </div>

      {error && <div className="form-error" style={{ marginTop: "1rem" }}>{error}</div>}
      {loading && <p className="muted">Loading your activity...</p>}

      <MyListings />

      <h2 className="section-title">Requests I received</h2>
      <div className="panel">
        {data.received.length === 0 && (
          <p className="muted">No one has requested your items yet.</p>
        )}
        {data.received.map((r) => (
          <RequestRow
            key={r.id}
            request={r}
            who={`Requested by ${r.requester}`}
            actions={
              <>
                {r.status === "pending" && (
                  <>
                    <button className="btn btn-primary btn-small" onClick={() => act(r.id, "accept")}>
                      Accept
                    </button>
                    <button className="btn btn-outline btn-small" onClick={() => act(r.id, "reject")}>
                      Reject
                    </button>
                  </>
                )}
                {r.status === "accepted" && (
                  <button className="btn btn-primary btn-small" onClick={() => act(r.id, "complete")}>
                    {r.item.transactionType === "sell" ? "Mark as sold" : "Mark as lent"}
                  </button>
                )}
              </>
            }
          />
        ))}
      </div>

      <h2 className="section-title">Requests I sent</h2>
      <div className="panel">
        {data.sent.length === 0 && (
          <p className="muted">You haven't requested anything yet. Browse the marketplace!</p>
        )}
        {data.sent.map((r) => (
          <RequestRow
            key={r.id}
            request={r}
            who={`Seller: ${r.seller}`}
            actions={
              (r.status === "pending" || r.status === "accepted") && (
                <button className="btn btn-outline btn-small" onClick={() => act(r.id, "cancel")}>
                  Cancel
                </button>
              )
            }
          />
        ))}
      </div>

      <AccountSettings />
    </div>
  );
}

export default Profile;