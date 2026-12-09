import { useState } from 'react';
import { useInventory } from '../context/InventoryContext.jsx';
import { totalStock } from '../lib/analytics.js';
import { Panel } from '../components/ui.jsx';

const TABS = [
  { key: 'in', label: 'Stock in (receive)' },
  { key: 'out', label: 'Stock out (dispatch)' },
  { key: 'transfer', label: 'Transfer between warehouses' },
];

export default function Movements() {
  const { data, recordMovement, transferStock } = useInventory();
  const { products, warehouses, movements } = data;
  const [tab, setTab] = useState('in');
  const [form, setForm] = useState({ productId: '', warehouseId: '', toWarehouseId: '', qty: 1, note: '' });
  const [message, setMessage] = useState(null); // { ok, text }
  const [saving, setSaving] = useState(false);
  const [filterType, setFilterType] = useState('all');
  const [filterProduct, setFilterProduct] = useState('all');

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const warehouseName = (id) => warehouses.find((w) => w.id === id)?.name || '—';
  const product = products.find((p) => p.id === form.productId);
  const available = product && form.warehouseId ? product.stock[form.warehouseId] || 0 : null;

  const submit = async (e) => {
    e.preventDefault();
    const qty = Number(form.qty);
    setSaving(true);
    const err =
      tab === 'transfer'
        ? await transferStock({ productId: form.productId, fromWarehouseId: form.warehouseId, toWarehouseId: form.toWarehouseId, qty, note: form.note })
        : await recordMovement({ type: tab, productId: form.productId, warehouseId: form.warehouseId, qty, note: form.note });
    setSaving(false);
    if (err) return setMessage({ ok: false, text: err });
    setMessage({ ok: true, text: tab === 'transfer' ? `Transferred ${qty} units.` : `Recorded stock ${tab} of ${qty} units.` });
    setForm((f) => ({ ...f, qty: 1, note: '' }));
  };

  const history = movements.filter(
    (m) => (filterType === 'all' || m.type === filterType) && (filterProduct === 'all' || m.productId === filterProduct)
  );

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Warehouse & Stock Movement</h1>
          <p className="muted">Record stock in and out, move stock between warehouses, and review the audit trail</p>
        </div>
      </div>

      <Panel title="New movement">
        <div className="tabs">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`tab ${tab === t.key ? 'active' : ''}`}
              onClick={() => { setTab(t.key); setMessage(null); }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form className="form" onSubmit={submit} noValidate>
          <div className="row">
            <label>Product
              <select className="input" value={form.productId} onChange={set('productId')} required>
                <option value="">Select product…</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
              </select>
            </label>
            <label>{tab === 'transfer' ? 'From warehouse' : 'Warehouse'}
              <select className="input" value={form.warehouseId} onChange={set('warehouseId')}>
                <option value="">Select…</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </label>
            {tab === 'transfer' && (
              <label>To warehouse
                <select className="input" value={form.toWarehouseId} onChange={set('toWarehouseId')}>
                  <option value="">Select…</option>
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </label>
            )}
            <label>Quantity
              <input type="number" min="1" className="input" value={form.qty} onChange={set('qty')} />
            </label>
          </div>
          <div className="row">
            <label>Note
              <input className="input" value={form.note} onChange={set('note')} placeholder="e.g. Supplier delivery, Order #251" />
            </label>
          </div>
          {available !== null && (
            <p className="muted small">Available in {warehouseName(form.warehouseId)}: {available} units</p>
          )}
          {message && <div className={message.ok ? 'success' : 'alert'}>{message.text}</div>}
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : `Record ${tab === 'transfer' ? 'transfer' : `stock ${tab}`}`}
            </button>
          </div>
        </form>
      </Panel>

      <Panel title="Audit history">
        <div className="toolbar">
          <select className="input" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option value="all">All types</option>
            <option value="in">Stock in</option>
            <option value="out">Stock out</option>
            <option value="transfer">Transfers</option>
          </select>
          <select className="input" value={filterProduct} onChange={(e) => setFilterProduct(e.target.value)}>
            <option value="all">All products</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th><th>Type</th><th>Product</th><th>Location</th><th className="num">Qty</th><th>Note</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 && <tr><td colSpan={6} className="muted center">No movements match.</td></tr>}
              {history.map((m) => (
                <tr key={m.id}>
                  <td>{m.date}</td>
                  <td><span className={`tag tag-${m.type}`}>{m.type}</span></td>
                  <td>{products.find((p) => p.id === m.productId)?.name}</td>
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
        <p className="muted small">Current total units on hand: {products.reduce((s, p) => s + totalStock(p), 0)}</p>
      </Panel>
    </section>
  );
}
