import { useMemo } from 'react';
import { useInventory } from '../context/InventoryContext.jsx';
import {
  buildInsights,
  fastMoving,
  poPatterns,
  slowMoving,
  stockStatus,
  suggestReorders,
  topOrderedProduct,
  totalStock,
  warehouseUsage,
} from '../lib/analytics.js';
import { BarChart, Panel, StatusBadge } from '../components/ui.jsx';

export default function Insights() {
  const { data } = useInventory();
  const { products, warehouses, suppliers, movements, purchaseOrders } = data;

  const insights = useMemo(
    () => buildInsights({ products, movements, purchaseOrders, warehouses, suppliers }),
    [products, movements, purchaseOrders, warehouses, suppliers]
  );
  const lowStock = useMemo(() => products.filter((p) => stockStatus(p) !== 'OK'), [products]);
  const fast = useMemo(() => fastMoving(products, movements), [products, movements]);
  const slow = useMemo(() => slowMoving(products, movements), [products, movements]);
  const usage = useMemo(() => warehouseUsage(products, warehouses), [products, warehouses]);
  const patterns = useMemo(() => poPatterns(purchaseOrders, suppliers), [purchaseOrders, suppliers]);
  const topOrdered = useMemo(() => topOrderedProduct(purchaseOrders, products), [purchaseOrders, products]);
  const reorders = useMemo(() => suggestReorders(products, movements), [products, movements]);

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>AI Inventory Insights</h1>
          <p className="muted">Rule-based insights from sample movement history. Runs offline, no live AI API.</p>
        </div>
      </div>

      <Panel title="Summary insights">
        <ul className="insight-list">
          {insights.map((i, idx) => (
            <li key={idx} className={`insight ${i.level}`}>{i.text}</li>
          ))}
        </ul>
      </Panel>

      <div className="two-col">
        <Panel title="1. Low-stock products">
          {lowStock.length === 0 ? (
            <p className="muted">Nothing below reorder level.</p>
          ) : (
            <ul className="plain-list">
              {lowStock.map((p) => (
                <li key={p.id} className="row-between">
                  <span>{p.name}: {totalStock(p)} / reorder {p.reorderLevel}</span>
                  <StatusBadge status={stockStatus(p)} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="2. Fast-moving stock">
          <BarChart data={fast.map((f) => ({ label: f.product.name, value: f.outflow }))} unit=" out" />
          {slow.length > 0 && (
            <p className="muted small">Slow-moving (no outflow): {slow.map((p) => p.name).join(', ')}</p>
          )}
        </Panel>
      </div>

      <div className="two-col">
        <Panel title="3. Warehouse utilization">
          <BarChart data={usage.map((u) => ({ label: `${u.label} (${u.used}/${u.capacity})`, value: u.pct }))} unit="%" />
        </Panel>

        <Panel title="4. Purchase order patterns">
          {patterns.length === 0 ? (
            <p className="muted">No purchase orders yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Supplier</th><th className="num">Orders</th><th className="num">Units</th><th className="num">Avg lines</th></tr>
                </thead>
                <tbody>
                  {patterns.map((r) => (
                    <tr key={r.supplier}>
                      <td>{r.supplier}</td>
                      <td className="num">{r.orders}</td>
                      <td className="num">{r.units}</td>
                      <td className="num">{r.avgLines}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {topOrdered && (
            <p className="muted small">Most ordered: {topOrdered.name} ({topOrdered.units} units)</p>
          )}
        </Panel>
      </div>

      <Panel title="5. Suggested reorder quantities">
        <p className="muted small">Rule: target = 2 × reorder level + recent outflow, minus current stock.</p>
        {reorders.length === 0 ? (
          <p className="muted">No reorders suggested right now.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Priority</th><th>Product</th><th className="num">On hand</th><th className="num">Reorder level</th><th className="num">Suggested qty</th></tr>
              </thead>
              <tbody>
                {reorders.map((r) => (
                  <tr key={r.product.id}>
                    <td><span className={`tag tag-${r.priority === 'High' ? 'out' : 'transfer'}`}>{r.priority}</span></td>
                    <td>{r.product.name}</td>
                    <td className="num">{r.stock}</td>
                    <td className="num">{r.product.reorderLevel}</td>
                    <td className="num"><strong>{r.suggested}</strong></td>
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
