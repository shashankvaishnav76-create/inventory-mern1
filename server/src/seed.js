// Usage (from the server folder): npm run seed
// Loads the sample warehouses, suppliers, products, movements and purchase orders once.
import 'dotenv/config';
import mongoose from 'mongoose';
import seed from './data/mockData.json' with { type: 'json' };
import { connectDB } from './config/db.js';
import { Warehouse, Supplier, Product, Movement, PurchaseOrder } from './models/index.js';

await connectDB(process.env.MONGODB_URI);

if (await Warehouse.exists({})) {
  console.log('Database already has data. Skipping seed.');
  await mongoose.disconnect();
  process.exit(0);
}

// The sample data uses short ids like "p1". Map each one to a real MongoDB ObjectId.
const idMap = new Map();
const newId = (oldId) => {
  if (!idMap.has(oldId)) idMap.set(oldId, new mongoose.Types.ObjectId());
  return idMap.get(oldId);
};

for (const w of seed.warehouses) {
  await Warehouse.create({ _id: newId(w.id), name: w.name, capacity: w.capacity });
}
for (const s of seed.suppliers) {
  await Supplier.create({ _id: newId(s.id), name: s.name, contact: s.contact });
}
for (const p of seed.products) {
  const stock = Object.fromEntries(Object.entries(p.stock).map(([wid, qty]) => [String(newId(wid)), qty]));
  await Product.create({
    _id: newId(p.id),
    sku: p.sku,
    name: p.name,
    category: p.category,
    supplierId: newId(p.supplierId),
    unitCost: p.unitCost,
    reorderLevel: p.reorderLevel,
    stock,
  });
}
for (const m of seed.movements) {
  await Movement.create({
    type: m.type,
    productId: newId(m.productId),
    warehouseId: newId(m.warehouseId),
    toWarehouseId: m.toWarehouseId ? newId(m.toWarehouseId) : null,
    qty: m.qty,
    note: m.note,
    date: m.date,
  });
}
for (const po of seed.purchaseOrders) {
  await PurchaseOrder.create({
    _id: newId(po.id),
    number: po.number,
    supplierId: newId(po.supplierId),
    status: po.status,
    createdAt: po.createdAt,
    receivedAt: po.receivedAt ?? null,
    lines: po.lines.map((l) => ({ productId: newId(l.productId), qty: l.qty })),
  });
}

console.log('Seeded warehouses, suppliers, products, stock, movements and purchase orders.');
await mongoose.disconnect();
