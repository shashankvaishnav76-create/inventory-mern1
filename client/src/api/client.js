// Calls the Express API. In development, Vite proxies /api to localhost:5000.
// In production, set VITE_API_URL to your server URL (for example https://inventory-api.onrender.com).
const BASE = `${import.meta.env.VITE_API_URL || ''}/api`;

async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
  return json;
}

export const api = {
  bootstrap: () => request('/bootstrap'),
  product: (id) => request(`/products/${encodeURIComponent(id)}`),
  createProduct: (body) => request('/products', { method: 'POST', body }),
  updateProduct: (id, body) => request(`/products/${encodeURIComponent(id)}`, { method: 'PUT', body }),
  recordMovement: (body) => request('/movements', { method: 'POST', body }),
  createPurchaseOrder: (body) => request('/purchase-orders', { method: 'POST', body }),
  receivePurchaseOrder: (id, warehouseId) =>
    request(`/purchase-orders/${encodeURIComponent(id)}/receive`, { method: 'POST', body: { warehouseId } }),
};
