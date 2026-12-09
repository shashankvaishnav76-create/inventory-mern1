import { Router } from 'express';
import { Product, Supplier, Warehouse, Movement, PurchaseOrder } from '../models/index.js';
import { addStock, httpError, logMovement } from '../services/stock.js';

const router = Router();

function validateFields(body = {}) {
  const { sku, name, unitCost, reorderLevel, supplierId } = body;
  if (!sku?.trim() || !name?.trim()) throw httpError(400, 'SKU and name are required.');
  if (!supplierId) throw httpError(400, 'Select a supplier.');
  if (Number(unitCost) < 0 || Number(reorderLevel) < 0) {
    throw httpError(400, 'Costs and levels cannot be negative.');
  }
}

// Only keep warehouse keys that exist and have a positive quantity
async function cleanStock(stock = {}) {
  const warehouses = await Warehouse.find({}, '_id');
  const validIds = new Set(warehouses.map((w) => String(w._id)));
  const clean = {};
  for (const [wid, value] of Object.entries(stock)) {
    const qty = Math.max(0, Number(value) || 0);
    if (validIds.has(wid) && qty > 0) clean[wid] = qty;
  }
  return clean;
}

router.get('/', async (req, res) => {
  const products = await Product.find().sort({ name: 1 });
  res.json(products);
});

router.post('/', async (req, res) => {
  validateFields(req.body);
  const { sku, name, category, supplierId, unitCost = 0, reorderLevel = 0, stock } = req.body;

  if (!(await Supplier.exists({ _id: supplierId }))) throw httpError(400, 'Unknown supplier.');

  const product = await Product.create({
    sku: sku.trim(),
    name: name.trim(),
    category,
    supplierId,
    unitCost: Number(unitCost) || 0,
    reorderLevel: Number(reorderLevel) || 0,
    stock: await cleanStock(stock),
  });
  res.status(201).json({ id: String(product._id) });
});

// Dynamic route: /api/products/:id
router.get('/:id', async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Product not found.');

  const [movements, purchaseOrders] = await Promise.all([
    Movement.find({ productId: product._id }).sort({ _id: -1 }),
    PurchaseOrder.find({ 'lines.productId': product._id }).select('-lines').sort({ _id: -1 }),
  ]);
  res.json({ product, movements, purchaseOrders });
});

// Edit a product. Stock changes made here are logged as "Manual adjustment" movements.
router.put('/:id', async (req, res) => {
  validateFields(req.body);
  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Product not found.');

  const { sku, name, category, supplierId, unitCost, reorderLevel, stock = {} } = req.body;
  Object.assign(product, {
    sku: sku.trim(),
    name: name.trim(),
    category,
    supplierId,
    unitCost: Number(unitCost) || 0,
    reorderLevel: Number(reorderLevel) || 0,
  });

  const adjustments = [];
  for (const [wid, value] of Object.entries(stock)) {
    const newQty = Math.max(0, Number(value) || 0);
    const oldQty = product.stock.get(wid) || 0;
    const diff = newQty - oldQty;
    if (diff !== 0) {
      product.stock.set(wid, newQty);
      adjustments.push({
        type: diff > 0 ? 'in' : 'out',
        productId: product._id,
        warehouseId: wid,
        qty: Math.abs(diff),
        note: 'Manual adjustment',
      });
    }
  }

  await product.save();
  for (const adj of adjustments) await logMovement(adj);
  res.json({ ok: true });
});

export default router;
