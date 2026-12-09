import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useInventory } from '../context/InventoryContext.jsx';
import { money, movementByDay, stockStatus, stockValue, totalStock, warehouseUsage } from '../lib/analytics.js';
import { BarChart, Panel, StatCard, StatusBadge } from '../components/ui.jsx';

export default function Dashboard() {
  const { data } = useInventory();
  const { products, warehouses, movements, purchaseOrders } = data;

  const summary = useMemo(() => ({
    skus: products.length,
    units: products.reduce((s, p) => s + totalStock(p), 0),
    value: products.reduce((s, p) => s + stockValue(p), 0),
    low: products.filter((p) => stockStatus(p) !== 'OK'),
    pending: purchaseOrders.filter((po) => po.status === 'Pending'),
  }), [products, purchaseOrders]);

  const usage = useMemo(() => warehouseUsage(products, warehouses), [products, warehouses]);
  const activity = useMemo(() => movementByDay(movements), [movements]);
  const recent = movements.slice(0, 6);

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Warehouse Dashboard</h1>
          <p className="muted">Stock summary, alerts and activity across {warehouses.length} warehouses</p>
        </div>
        <div className="actions">
          <Link to="/movements" className="btn">Record movement</Link>
          <Link to="/purchasing" className="btn btn-primary">New purchase order</Link>
        </div>
      </div>

      <div className="stats">
        <StatCard label="Products (SKUs)" value={summary.skus} />
        <StatCard label="Units on hand" value={summary.units.toLocaleString('en-IN')} />
        <StatCard label="Stock value" value={money(summary.value)} />
        <StatCard label="Low / out of stock" value={summary.low.length} tone={summary.low.length ? 'warn' : ''} />
        <StatCard label="Open purchase orders" value={summary.pending.length} />
      </div>

      <Panel title="Low-stock alerts">
        {summary.low.length === 0 ? (
          <p className="muted">All products are above reorder level.</p>
        ) : (
          <div className="alert-grid">
            {summary.low.map((p) => (
              <div key={p.id} className="card alert-card">
                <div className="row-between">
                  <strong>{p.name}</strong>
                  <StatusBadge status={stockStatus(p)} />
                </div>
                <span className="muted small">{p.sku}</span>
                <span>
                  {totalStock(p)} units · reorder at {p.reorderLevel}
                </span>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <div className="two-col">
        <Panel title="Receiving alerts">
          {summary.pending.length === 0 ? (
            <p className="muted">No deliveries pending.</p>
          ) : (
            <ul className="plain-list">
              {summary.pending.map((po) => (
                <li key={po.id}>
                  <strong>{po.number}</strong> · {po.lines.length} line(s) waiting
                  <span className="muted small"> · created {po.createdAt}</span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/purchasing" className="small">Go to purchasing →</Link>
        </Panel>

        <Panel title="Warehouse activity">
          <ul className="plain-list">
            {recent.map((m) => {
              const p = products.find((x) => x.id === m.productId);
              return (
                <li key={m.id}>
                  <span className={`tag tag-${m.type}`}>{m.type}</span> {p?.name} × {m.qty}
                  <span className="muted small"> · {m.date} · {m.note}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <div className="two-col">
        <Panel title="Warehouse utilization">
          <BarChart data={usage.map((u) => ({ label: u.label, value: u.pct }))} unit="%" />
        </Panel>
        <Panel title="Units moved per day">
          <BarChart data={activity.map((a) => ({ label: a.label, value: a.value }))} />
        </Panel>
      </div>
    </section>
  );
}
