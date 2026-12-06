import { Link } from "react-router-dom";

function Landing() {
  return (
    <>
      <nav className="landing-nav">
        <div className="logo">
          Campus<span>Loop</span>
        </div>
        <Link to="/login" className="btn btn-outline">
          Login
        </Link>
      </nav>

      <section className="hero">
        <div>
          <h1>
            Buy, sell and borrow <em>campus essentials</em> from students like you.
          </h1>
          <p>
            CampusLoop is the private marketplace for your college. Save money,
            reuse what you already have, and find books, calculators and lab gear
            nearby.
          </p>
          <div className="hero-buttons">
            <Link to="/register" className="btn btn-primary">
              Get Started
            </Link>
            <Link to="/login" className="btn btn-outline">
              Login
            </Link>
          </div>
        </div>

        <div className="preview-stack">
          <div className="preview-card">
            <div className="preview-img" style={{ background: "#ccfbf1" }}>📚</div>
            <h3>Engineering Maths</h3>
            <span className="tag">Sell · ₹250</span>
          </div>
          <div className="preview-card">
            <div className="preview-img" style={{ background: "#ffedd5" }}>🧮</div>
            <h3>Scientific Calculator</h3>
            <span className="tag tag-orange">Borrow · 3 days</span>
          </div>
          <div className="preview-card">
            <div className="preview-img" style={{ background: "#ede9fe" }}>🔬</div>
            <h3>Lab Coat (M)</h3>
            <span className="tag">Sell · ₹150</span>
          </div>
          <div className="preview-card">
            <div className="preview-img" style={{ background: "#fee2e2" }}>🎧</div>
            <h3>Headphones</h3>
            <span className="tag tag-orange">Borrow · 1 week</span>
          </div>
        </div>
      </section>

      <section className="how">
        <h2>How it works</h2>
        <div className="steps">
          <div className="step">
            <div className="step-icon">📸</div>
            <h3>1. List your item</h3>
            <p>Add a photo, a price or borrowing terms, and you're live.</p>
          </div>
          <div className="step">
            <div className="step-icon">🤝</div>
            <h3>2. Send a request</h3>
            <p>Find what you need and request it. The seller accepts or declines.</p>
          </div>
          <div className="step">
            <div className="step-icon">💬</div>
            <h3>3. Chat and meet</h3>
            <p>Once accepted, chat in the app and meet on campus to finish up.</p>
          </div>
        </div>
      </section>
    </>
  );
}

export default Landing;