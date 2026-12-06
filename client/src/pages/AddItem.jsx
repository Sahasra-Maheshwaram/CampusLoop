import { useState } from "react";
import { useNavigate } from "react-router-dom";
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

function AddItem() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "books",
    condition: "good",
    transactionType: "sell",
    price: "",
    borrowTerms: "",
    availabilityInfo: "",
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleImage(e) {
    const file = e.target.files[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Only JPG, PNG or WebP images are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      return;
    }

    setError("");
    setImage(file);
    setPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!image) {
      setError("Please add a photo of your item.");
      return;
    }

    // FormData is how a browser sends text fields and a file together
    const data = new FormData();
    data.append("image", image);
    data.append("title", form.title);
    data.append("description", form.description);
    data.append("category", form.category);
    data.append("condition", form.condition);
    data.append("transactionType", form.transactionType);
    data.append("price", form.price);
    data.append("borrowTerms", form.borrowTerms);
    data.append("availabilityInfo", form.availabilityInfo);

    setSubmitting(true);
    try {
      await api.postForm("/items", data);
      navigate("/home");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="form-page">
      <h1>List an item</h1>
      <p className="muted">Add an original photo of the item you want to sell or lend.</p>

      {error && <div className="form-error">{error}</div>}

      <form onSubmit={handleSubmit} className="panel">
        <div className="form-group">
          <label htmlFor="image">Photo</label>
          <input id="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImage} />
          <div className="form-hint">JPG, PNG or WebP, up to 5 MB.</div>
          {preview && <img src={preview} alt="Preview of your item" className="image-preview" />}
        </div>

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
            <input
              id="borrowTerms"
              name="borrowTerms"
              value={form.borrowTerms}
              onChange={handleChange}
              placeholder="e.g. Up to 3 days, return in the same condition"
              maxLength={255}
              required
            />
          </div>
        )}

        <div className="form-group">
          <label htmlFor="availabilityInfo">Availability (optional)</label>
          <input
            id="availabilityInfo"
            name="availabilityInfo"
            value={form.availabilityInfo}
            onChange={handleChange}
            placeholder="e.g. Available after 4 PM on weekdays"
            maxLength={255}
          />
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? "Saving..." : "List item"}
        </button>
      </form>
    </div>
  );
}

export default AddItem;