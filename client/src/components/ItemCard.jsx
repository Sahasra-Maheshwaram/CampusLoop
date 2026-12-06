import { Link } from "react-router-dom";

export const CATEGORY_LABELS = {
  books: "Books",
  calculators: "Calculators",
  lab_equipment: "Lab equipment",
  stationery: "Stationery",
  accessories: "Accessories",
  electronics: "Electronics",
  other: "Other",
};

function ItemCard({ item }) {
  const isSell = item.transactionType === "sell";

  return (
    <Link to={`/items/${item.id}`} className="item-card">
      <img src={item.imageUrl} alt={item.title} className="item-card-img" />
      <div className="item-card-body">
        <h3>{item.title}</h3>
        <div className="item-card-meta">
          <span className={isSell ? "tag" : "tag tag-orange"}>
            {isSell ? `₹${item.price}` : "Borrow"}
          </span>
          <span className="muted small">{CATEGORY_LABELS[item.category]}</span>
        </div>
        {!isSell && <p className="muted small clamp">{item.borrowTerms}</p>}
        <p className="muted small">By {item.seller.fullName}</p>
      </div>
    </Link>
  );
}

export default ItemCard;