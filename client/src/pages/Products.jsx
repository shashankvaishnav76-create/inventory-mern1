import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useInventory } from '../context/InventoryContext.jsx';
import { money, stockStatus, stockValue, totalStock } from '../lib/analytics.js';
import { Panel, StatusBadge } from '../components/ui.jsx';

const CATEGORIES = ['Electronics', 'Food', 'Office'];

function blankProduct(warehouses) {
  return {
    sku: '',
    name: '',
    category: 'Electronics',
    supplierId: '',
    unitCost: 0,
    reorderLevel: 10,
    stock: Object.fromEntries(warehouses.map((w) => [w.id, 0])),
  };
}

// Used for both "Add product" and "Edit product"
function ProductForm({ initial, onDone }) {
  const { data, addProduct, updateProduct } = useInventory();
  const [form, setForm] = useState(() => initial || blankProduct(data.warehouses));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setStock = (wid) => (e) =>
    setForm((f) => ({ ...f, stock: { ...f.stock, [wid]: Math.max(0, Number(e.target.value) || 0) } }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.sku.trim() || !form.name.trim()) return setError('SKU and name are required.');
    if (!form.supplierId) return setError('Select a supplier.');
    if (Number(form.unitCost) < 0 || Number(form.reorderLevel) < 0) return setError('Costs and levels cannot be negative.');
    const duplicate = data.products.some(
      (p) => p.sku.toLowerCase() === form.sku.trim().toLowerCase() && p.id !== initial?.id
    );
    if (duplicate) return setError('This SKU already exists.');

    const fields = {
      ...form,
      sku: form.sku.trim(),
      name: form.name.trim(),
      unitCost: Number(form.unitCost),
      reorderLevel: Number(form.reorderLevel),
    };
    setSaving(true);
    const err = initial ? await updateProduct(initial.id, fields) : await addProduct(fields);
    setSaving(false);
    if (err) return setError(err);
    onDone();
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      {error && <div className="alert">{error}</div>}
      <div className="row">
        <label>SKU *<input className="input" value={form.sku} onChange={set('sku')} placeholder="SKU-EL-010" /></label>
        <label>Name *<input className="input" value={form.name} onChange={set('name')} /></label>
      </div>
      <div className="row">
        <label>Category
          <select className="input" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Supplier
          <select className="input" value={form.supplierId} onChange={set('supplierId')}>
            <option value="">Select…</option>
            {data.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label>Unit cost (₹)<input type="number" min="0" className="input" value={form.unitCost} onChange={set('unitCost')} /></label>
        <label>Reorder level<input type="number" min="0" className="input" value={form.reorderLevel} onChange={set('reorderLevel')} /></label>
      </div>
      <div className="row">
        {data.warehouses.map((w) => (
          <label key={w.id}>
            Stock in {w.name}
            <input type="number" min="0" className="input" value={form.stock[w.id] ?? 0} onChange={setStock(w.id)} />
          </label>
        ))}
      </div>
      <div className="form-actions">
        <button type="button" className="btn" onClick={onDone}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : initial ? 'Save changes' : 'Add product'}
        </button>
      </div>
    </form>
  );
}

export default function Products() {
  const { data } = useInventory();
  const { products, warehouses, suppliers } = data;
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [location, setLocation] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [editing, setEditing] = useState(null); // null | 'new' | product id

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products
      .filter((p) => category === 'All' || p.category === category)
      .filter((p) => location === 'all' || (p.stock[location] || 0) > 0)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
      .map((p) => ({
        p,
        qty: location === 'all' ? totalStock(p) : p.stock[location] || 0,
      }));
    const sorters = {
      name: (a, b) => a.p.name.localeCompare(b.p.name),
      stock: (a, b) => a.qty - b.qty,
      value: (a, b) => stockValue(b.p) - stockValue(a.p),
    };
    return list.sort(sorters[sortBy]);
  }, [products, query, category, location, sortBy]);

  const editingProduct = editing && editing !== 'new' ? products.find((p) => p.id === editing) : null;
  const supplierName = (id) => suppliers.find((s) => s.id === id)?.name || '—';

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Product & Stock Catalog</h1>
          <p className="muted">{products.length} SKUs · search, filter by category or location, sort</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>+ Add product</button>
      </div>

      {editing && (
        <Panel title={editing === 'new' ? 'New product' : `Edit ${editingProduct?.name ?? ''}`}>
          <ProductForm
            key={editing}
            initial={editingProduct || null}
            onDone={() => setEditing(null)}
          />
        </Panel>
      )}

      <div className="toolbar">
        <input className="input search" placeholder="Search name or SKU…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option>All</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="input" value={location} onChange={(e) => setLocation(e.target.value)}>
          <option value="all">All locations</option>
          {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select className="input" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="name">Sort: name</option>
          <option value="stock">Sort: lowest stock</option>
          <option value="value">Sort: highest value</option>
        </select>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Name</th>
              <th>Category</th>
              <th>Supplier</th>
              <th className="num">{location === 'all' ? 'Total stock' : 'Stock here'}</th>
              <th className="num">Reorder</th>
              <th className="num">Value</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={9} className="muted center">No products match these filters.</td></tr>
            )}
            {rows.map(({ p, qty }) => (
              <tr key={p.id}>
                <td className="mono">{p.sku}</td>
                <td><Link to={`/products/${p.id}`}>{p.name}</Link></td>
                <td>{p.category}</td>
                <td>{supplierName(p.supplierId)}</td>
                <td className="num">{qty}</td>
                <td className="num">{p.reorderLevel}</td>
                <td className="num">{money(stockValue(p))}</td>
                <td><StatusBadge status={stockStatus(p)} /></td>
                <td><button className="btn btn-sm" onClick={() => setEditing(p.id)}>Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
