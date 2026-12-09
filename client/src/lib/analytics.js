// Stock helpers and rule-based "AI-style" insights. No API or model: plain rules over local data.

export const totalStock = (p) => Object.values(p.stock).reduce((a, b) => a + b, 0);
export const stockValue = (p) => totalStock(p) * p.unitCost;
export const money = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export function stockStatus(p) {
  const t = totalStock(p);
  if (t === 0) return 'Out';
  if (t <= p.reorderLevel) return 'Low';
  return 'OK';
}

// Units sent out (type "out") per product: the basis for fast/slow-moving rules
export function outflowByProduct(movements) {
  const out = {};
  movements.forEach((m) => {
    if (m.type === 'out') out[m.productId] = (out[m.productId] || 0) + m.qty;
  });
  return out;
}

export function fastMoving(products, movements, limit = 5) {
  const out = outflowByProduct(movements);
  return products
    .map((p) => ({ product: p, outflow: out[p.id] || 0 }))
    .filter((x) => x.outflow > 0)
    .sort((a, b) => b.outflow - a.outflow)
    .slice(0, limit);
}

export function slowMoving(products, movements) {
  const out = outflowByProduct(movements);
  return products.filter((p) => !out[p.id] && totalStock(p) > 0);
}

export function warehouseUsage(products, warehouses) {
  return warehouses.map((w) => {
    const used = products.reduce((s, p) => s + (p.stock[w.id] || 0), 0);
    return { id: w.id, label: w.name, used, capacity: w.capacity, pct: Math.round((used / w.capacity) * 100) };
  });
}

export function poPatterns(purchaseOrders, suppliers) {
  return suppliers
    .map((s) => {
      const orders = purchaseOrders.filter((po) => po.supplierId === s.id);
      const lines = orders.flatMap((po) => po.lines);
      return {
        supplier: s.name,
        orders: orders.length,
        units: lines.reduce((n, l) => n + l.qty, 0),
        avgLines: orders.length ? (lines.length / orders.length).toFixed(1) : '0',
      };
    })
    .filter((r) => r.orders > 0);
}

export function topOrderedProduct(purchaseOrders, products) {
  const counts = {};
  purchaseOrders.forEach((po) =>
    po.lines.forEach((l) => (counts[l.productId] = (counts[l.productId] || 0) + l.qty))
  );
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (!top) return null;
  const product = products.find((p) => p.id === top[0]);
  return product ? { name: product.name, units: top[1] } : null;
}

// Suggested reorder = (2 x reorder level + recent outflow) - current stock
export function suggestReorders(products, movements) {
  const out = outflowByProduct(movements);
  return products
    .map((p) => {
      const stock = totalStock(p);
      const target = p.reorderLevel * 2 + (out[p.id] || 0);
      const suggested = Math.max(0, target - stock);
      let priority = null;
      if (stock <= p.reorderLevel) priority = 'High';
      else if (stock <= p.reorderLevel * 1.5) priority = 'Medium';
      return { product: p, stock, suggested, priority };
    })
    .filter((r) => r.priority && r.suggested > 0)
    .sort((a, b) => (a.priority === b.priority ? b.suggested - a.suggested : a.priority === 'High' ? -1 : 1));
}

// Units moved per day for the activity chart
export function movementByDay(movements, days = 14) {
  const byDay = {};
  movements.forEach((m) => (byDay[m.date] = (byDay[m.date] || 0) + m.qty));
  return Object.keys(byDay)
    .sort()
    .slice(-days)
    .map((date) => ({ label: date.slice(5), value: byDay[date] }));
}

export function buildInsights({ products, movements, purchaseOrders, warehouses, suppliers }) {
  const insights = [];
  const low = products.filter((p) => stockStatus(p) !== 'OK');
  const out = products.filter((p) => stockStatus(p) === 'Out');
  const pending = purchaseOrders.filter((po) => po.status === 'Pending');

  if (low.length) {
    insights.push({ level: 'action', text: `${low.length} product(s) at or below reorder level: ${low.slice(0, 3).map((p) => p.name).join(', ')}.` });
  }
  if (out.length) {
    insights.push({ level: 'action', text: `${out.map((p) => p.name).join(', ')} has no stock left in any warehouse.` });
  }
  const fast = fastMoving(products, movements, 1)[0];
  if (fast) {
    insights.push({ level: 'info', text: `${fast.product.name} is the fastest-moving item with ${fast.outflow} units sent out.` });
  }
  const slow = slowMoving(products, movements);
  if (slow.length) {
    insights.push({ level: 'suggest', text: `${slow.map((p) => p.name).join(', ')} had no outbound movement. Consider lowering its reorder level.` });
  }
  warehouseUsage(products, warehouses)
    .filter((w) => w.pct >= 80)
    .forEach((w) => insights.push({ level: 'action', text: `${w.label} is at ${w.pct}% capacity. Consider transferring stock elsewhere.` }));

  if (pending.length) {
    insights.push({ level: 'suggest', text: `${pending.length} purchase order(s) are waiting to be received.` });
  }
  const topSupplier = poPatterns(purchaseOrders, suppliers).sort((a, b) => b.units - a.units)[0];
  if (topSupplier) {
    insights.push({ level: 'info', text: `${topSupplier.supplier} receives the most units on purchase orders (${topSupplier.units} units).` });
  }
  const top = suggestReorders(products, movements)[0];
  if (top) {
    insights.push({ level: top.priority === 'High' ? 'action' : 'suggest', text: `Reorder ${top.suggested} × ${top.product.name} (${top.priority} priority).` });
  }
  return insights;
}
