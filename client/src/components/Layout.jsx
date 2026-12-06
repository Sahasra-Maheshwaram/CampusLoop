import { NavLink, Outlet } from "react-router-dom";

function Layout() {
  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="logo">
          Campus<span>Loop</span>
        </div>
      </header>

      <main className="app-main">
        <Outlet />
      </main>

      <nav className="bottom-nav" aria-label="Main navigation">
        <NavLink
          to="/home"
          className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}
        >
          <span className="nav-icon">🏠</span>
          <span>Home</span>
        </NavLink>

        <NavLink to="/add" className="nav-add" aria-label="Add an item">
          +
        </NavLink>

        <NavLink
          to="/profile"
          className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}
        >
          <span className="nav-icon">👤</span>
          <span>Profile</span>
        </NavLink>
      </nav>
    </div>
  );
}

export default Layout;