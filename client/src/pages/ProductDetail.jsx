import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useInventory } from '../context/InventoryContext.jsx';
import { money, stockStatus, stockValue, totalStock } from '../lib/analytics.js';
import { Panel, StatusBadge } from '../components/ui.jsx';

// Dynamic route /products/:id — fetches this one product from /api/products/:id
export default function ProductDetail() {
  const { id } = useParams();
  const { data } = useInventory();
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setError('');
    api
      .product(id)
      .then((d) => !cancelled && setDetail(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
    // Refetch when the id changes or when any inventory change reloads the data
  }, [id, data]);

  if (error) {
    return (
      <div className="empty">
        <div className="alert">{error}</div>
        <Link to="/products">Back to products</Link>
      </div>
    );
  }
  if (!detail) return <p className="muted">Loading product…</p>;

  const { product, movements, purchaseOrders } = detail;
  const warehouseName = (wid) => data.warehouses.find((w) => w.id === wid)?.name || '—';
  const supplier = data.suppliers.find((s) => s.id === product.supplierId)?.name || '—';

  return (
    <section>
      <Link to="/products" className="small">← Back to catalog</Link>
      <div className="page-header" style={{ marginTop: '0.5rem' }}>
        <div>
          <h1>{product.name}</h1>
          <p className="muted mono">{product.sku} · {product.category} · {supplier}</p>
        </div>
        <StatusBadge status={stockStatus(product)} />
      </div>

      <div className="stats">
        <div className="card stat-card"><span className="muted small">Total stock</span><strong className="stat-value">{totalStock(product)}</strong></div>
        <div className="card stat-card"><span className="muted small">Reorder level</span><strong className="stat-value">{product.reorderLevel}</strong></div>
        <div className="card stat-card"><span className="muted small">Unit cost</span><strong className="stat-value">{money(product.unitCost)}</strong></div>
        <div className="card stat-card"><span className="muted small">Stock value</span><strong className="stat-value">{money(stockValue(product))}</strong></div>
      </div>

      <div className="two-col">
        <Panel title="Stock by warehouse">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Warehouse</th><th className="num">Units</th></tr></thead>
              <tbody>
                {data.warehouses.map((w) => (
                  <tr key={w.id}>
                    <td>{w.name}</td>
                    <td className="num">{product.stock[w.id] || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Purchase orders">
          {purchaseOrders.length === 0 ? (
            <p className="muted">No purchase orders for this product.</p>
          ) : (
            <ul className="plain-list">
              {purchaseOrders.map((po) => (
                <li key={po.id}>
                  <strong>{po.number}</strong> · {po.status}
                  <span className="muted small"> · {po.createdAt}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Movement history">
        {movements.length === 0 ? (
          <p className="muted">No movements yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Date</th><th>Type</th><th>Location</th><th className="num">Qty</th><th>Note</th></tr></thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td>{m.date}</td>
                    <td><span className={`tag tag-${m.type}`}>{m.type}</span></td>
                    <td>
                      {m.type === 'transfer'
                        ? `${warehouseName(m.warehouseId)} → ${warehouseName(m.toWarehouseId)}`
                        : warehouseName(m.warehouseId)}
                    </td>
                    <td className="num">{m.qty}</td>
                    <td className="muted">{m.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </section>
  );
}
