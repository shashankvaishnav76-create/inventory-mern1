import { NavLink, Route, Routes, Link } from 'react-router-dom';
import { useInventory } from './context/InventoryContext.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Products from './pages/Products.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Movements from './pages/Movements.jsx';
import Purchasing from './pages/Purchasing.jsx';
import Insights from './pages/Insights.jsx';

export default function App() {
  const { status, error, reload } = useInventory();

  if (status === 'loading') {
    return <div className="empty"><p className="muted">Loading inventory…</p></div>;
  }
  if (status === 'error') {
    return (
      <div className="empty">
        <div className="alert">Could not load data: {error}</div>
        <p className="muted small">Check that DATABASE_URL is set and the database is seeded.</p>
        <button className="btn btn-primary" onClick={reload}>Retry</button>
      </div>
    );
  }

  return (
    <>
      <header className="navbar">
        <div className="container nav-inner">
          <Link to="/" className="brand">📦 StockHub</Link>
          <nav className="nav-links">
            <NavLink to="/" end>Dashboard</NavLink>
            <NavLink to="/products">Products</NavLink>
            <NavLink to="/movements">Movements</NavLink>
            <NavLink to="/purchasing">Purchasing</NavLink>
            <NavLink to="/insights">AI Insights</NavLink>
          </nav>
        </div>
      </header>
      <main className="container">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/movements" element={<Movements />} />
          <Route path="/purchasing" element={<Purchasing />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="*" element={<div className="empty"><h1>404</h1><Link to="/">Go to dashboard</Link></div>} />
        </Routes>
      </main>
    </>
  );
}
