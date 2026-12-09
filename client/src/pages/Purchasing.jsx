import { useState } from 'react';
import { useInventory } from '../context/InventoryContext.jsx';
import { money } from '../lib/analytics.js';
import { Panel } from '../components/ui.jsx';

const emptyLine = () => ({ productId: '', qty: 10 });

export default function Purchasing() {
  const { data, createPurchaseOrder, receivePurchaseOrder } = useInventory();
  const { suppliers, products, purchaseOrders, warehouses } = data;
  const [supplierId, setSupplierId] = useState('');
  const [lines, setLines] = useState([emptyLine()]);
  const [message, setMessage] = useState(null);
  const [receiveInto, setReceiveInto] = useState({}); // poId -> warehouseId

  const supplierProducts = products.filter((p) => !supplierId || p.supplierId === supplierId);
  const priceOf = (id) => products.find((p) => p.id === id)?.unitCost || 0;
  const nameOf = (id) => products.find((p) => p.id === id)?.name || '—';
  const total = lines.reduce((s, l) => s + priceOf(l.productId) * (Number(l.qty) || 0), 0);
  const supplierName = (id) => suppliers.find((s) => s.id === id)?.name || '—';

  const updateLine = (i, key, value) =>
    setLines((ls) => ls.map((l, idx) => (idx === i ? { ...l, [key]: value } : l)));

  const submit = async (e) => {
    e.preventDefault();
    const err = await createPurchaseOrder({
      supplierId,
      lines: lines.map((l) => ({ productId: l.productId, qty: Number(l.qty) })),
    });
    if (err) return setMessage({ ok: false, text: err });
    setMessage({ ok: true, text: 'Purchase order created and marked Pending.' });
    setSupplierId('');
    setLines([emptyLine()]);
  };

  const receive = async (po) => {
    const wid = receiveInto[po.id] || warehouses[0]?.id;
    const err = await receivePurchaseOrder(po.id, wid);
    setMessage(err ? { ok: false, text: err } : { ok: true, text: `${po.number} received into stock.` });
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Suppliers & Purchase Orders</h1>
          <p className="muted">Create sample purchase orders and receive them into stock</p>
        </div>
      </div>

      {message && <div className={message.ok ? 'success' : 'alert'}>{message.text}</div>}

      <div className="supplier-grid">
        {suppliers.map((s) => {
          const orders = purchaseOrders.filter((po) => po.supplierId === s.id);
          const pending = orders.filter((po) => po.status === 'Pending').length;
          return (
            <div key={s.id} className="card supplier-card">
              <strong>{s.name}</strong>
              <span className="muted small">{s.contact}</span>
              <span className="small">{orders.length} orders · {pending} pending</span>
            </div>
          );
        })}
      </div>

      <div className="two-col">
        <Panel title="New purchase order">
          <form className="form" onSubmit={submit} noValidate>
            <label>Supplier
              <select className="input" value={supplierId} onChange={(e) => { setSupplierId(e.target.value); setLines([emptyLine()]); }}>
                <option value="">Select supplier…</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>

            {lines.map((l, i) => (
              <div className="row line-row" key={i}>
                <select className="input" value={l.productId} onChange={(e) => updateLine(i, 'productId', e.target.value)}>
                  <option value="">Product…</option>
                  {supplierProducts.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input type="number" min="1" className="input qty-input" value={l.qty} onChange={(e) => updateLine(i, 'qty', e.target.value)} />
                {lines.length > 1 && (
                  <button type="button" className="btn btn-sm" onClick={() => setLines((ls) => ls.filter((_, idx) => idx !== i))}>✕</button>
                )}
              </div>
            ))}
            <div>
              <button type="button" className="btn btn-sm" onClick={() => setLines((ls) => [...ls, emptyLine()])}>+ Add line</button>
            </div>

            <div className="po-preview">
              <strong>Purchase request preview</strong>
              <span className="muted small">{supplierName(supplierId)}</span>
              {lines.filter((l) => l.productId).map((l, i) => (
                <div key={i} className="po-line">
                  <span>{nameOf(l.productId)} × {l.qty}</span>
                  <span>{money(priceOf(l.productId) * (Number(l.qty) || 0))}</span>
                </div>
              ))}
              <div className="po-line total">
                <span>Total</span><span>{money(total)}</span>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">Create purchase order</button>
            </div>
          </form>
        </Panel>

        <Panel title="Purchase orders">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>PO</th><th>Supplier</th><th className="num">Lines</th><th className="num">Value</th><th>Status</th><th>Receive</th></tr>
              </thead>
              <tbody>
                {purchaseOrders.length === 0 && <tr><td colSpan={6} className="muted center">No orders yet.</td></tr>}
                {purchaseOrders.map((po) => (
                  <tr key={po.id}>
                    <td className="mono">{po.number}</td>
                    <td>{supplierName(po.supplierId)}</td>
                    <td className="num">{po.lines.length}</td>
                    <td className="num">{money(po.lines.reduce((s, l) => s + priceOf(l.productId) * l.qty, 0))}</td>
                    <td><span className={`tag tag-${po.status === 'Pending' ? 'out' : 'in'}`}>{po.status}</span></td>
                    <td>
                      {po.status === 'Pending' ? (
                        <div className="receive-cell">
                          <select
                            className="input"
                            value={receiveInto[po.id] || warehouses[0]?.id}
                            onChange={(e) => setReceiveInto((r) => ({ ...r, [po.id]: e.target.value }))}
                          >
                            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                          </select>
                          <button className="btn btn-sm btn-primary" onClick={() => receive(po)}>Receive</button>
                        </div>
                      ) : (
                        <span className="muted small">{po.receivedAt}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </section>
  );
}
