import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../services/api.js";

const CATEGORIES = [
  ["books", "Books"],
  ["calculators", "Calculators"],
  ["lab_equipment", "Lab equipment"],
  ["stationery", "Stationery"],
  ["accessories", "Accessories"],
  ["electronics", "Electronics"],
  ["other", "Other"],
];

const CONDITIONS = [
  ["new", "New"],
  ["like_new", "Like new"],
  ["good", "Good"],
  ["fair", "Fair"],
];

function EditItem() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get(`/items/${id}`)
      .then(({ item }) =>
        setForm({
          title: item.title,
          description: item.description,
          category: item.category,
          condition: item.condition,
          transactionType: item.transactionType,
          price: item.price ?? "",
          borrowTerms: item.borrowTerms ?? "",
          availabilityInfo: item.availabilityInfo ?? "",
        })
      )
      .catch((err) => setLoadError(err.message));
  }, [id]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.put(`/items/${id}`, form);
      navigate("/profile");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <div className="empty">
        <h3>{loadError}</h3>
        <Link to="/profile" className="btn btn-outline">Back to profile</Link>
      </div>
    );
  }
  if (!form) return <p className="muted">Loading...</p>;

  return (
    <div className="form-page">
      <Link to="/profile" className="back-link">← Back to profile</Link>
      <h1>Edit listing</h1>
      <p className="muted">The photo can't be changed yet. To use a new photo, list the item again.</p>

      {error && <div className="form-error">{error}</div>}

      <form onSubmit={handleSubmit} className="panel">
        <div className="form-group">
          <label htmlFor="title">Item name</label>
          <input id="title" name="title" value={form.title} onChange={handleChange} maxLength={120} required />
        </div>

        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea id="description" name="description" value={form.description} onChange={handleChange} rows={4} required />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="category">Category</label>
            <select id="category" name="category" value={form.category} onChange={handleChange}>
              {CATEGORIES.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="condition">Condition</label>
            <select id="condition" name="condition" value={form.condition} onChange={handleChange}>
              {CONDITIONS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="transactionType">I want to</label>
          <select id="transactionType" name="transactionType" value={form.transactionType} onChange={handleChange}>
            <option value="sell">Sell this item</option>
            <option value="borrow">Lend this item</option>
          </select>
        </div>

        {form.transactionType === "sell" ? (
          <div className="form-group">
            <label htmlFor="price">Price (₹)</label>
            <input id="price" name="price" type="number" min="1" step="1" value={form.price} onChange={handleChange} required />
          </div>
        ) : (
          <div className="form-group">
            <label htmlFor="borrowTerms">Borrowing terms</label>
            <input id="borrowTerms" name="borrowTerms" value={form.borrowTerms} onChange={handleChange} maxLength={255} required />
          </div>
        )}

        <div className="form-group">
          <label htmlFor="availabilityInfo">Availability (optional)</label>
          <input id="availabilityInfo" name="availabilityInfo" value={form.availabilityInfo} onChange={handleChange} maxLength={255} />
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? "Saving..." : "Save changes"}
        </button>
      </form>
    </div>
  );
}

export default EditItem;