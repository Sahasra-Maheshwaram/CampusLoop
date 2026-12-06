import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../services/api.js";
import ItemCard, { CATEGORY_LABELS } from "../components/ItemCard.jsx";

function Home() {
  const { student } = useAuth();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [type, setType] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  // Reload whenever a filter changes. The short delay waits for the
  // student to stop typing so we don't call the server on every keystroke.
  useEffect(() => {
    const timer = setTimeout(async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (category) params.set("category", category);
      if (type) params.set("type", type);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);

      setLoading(true);
      setError("");
      try {
        const data = await api.get(`/items?${params.toString()}`);
        setItems(data.items);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [search, category, type, minPrice, maxPrice]);

  return (
    <div>
      <h1>Hi {student.fullName.split(" ")[0]}, what do you need today?</h1>
      <p className="muted">Find books, calculators and more from students on campus.</p>

      <input
        className="search-box"
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search items..."
        aria-label="Search items"
      />

      <div className="chips">
        <button
          className={"chip" + (category === "" ? " chip-active" : "")}
          onClick={() => setCategory("")}
        >
          All
        </button>
        {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
          <button
            key={value}
            className={"chip" + (category === value ? " chip-active" : "")}
            onClick={() => setCategory(value)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="filters">
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Transaction type">
          <option value="">Buy and borrow</option>
          <option value="sell">Buy only</option>
          <option value="borrow">Borrow only</option>
        </select>
        <input
          type="number"
          min="0"
          placeholder="Min ₹"
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
          aria-label="Minimum price"
        />
        <input
          type="number"
          min="0"
          placeholder="Max ₹"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          aria-label="Maximum price"
        />
      </div>

      {error && <div className="form-error">{error}</div>}
      {loading && <p className="muted">Loading items...</p>}

      {!loading && !error && items.length === 0 && (
        <div className="empty">
          <div className="empty-icon">🛍️</div>
          <h3>Nothing here yet</h3>
          <p className="muted">Try different filters, or tap the + button to list the first item.</p>
        </div>
      )}

      <div className="item-grid">
        {items.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}

export default Home;