import { Router } from 'express';
import { Movement, Product, Warehouse } from '../models/index.js';
import { addStock, httpError, logMovement, takeStock } from '../services/stock.js';

const router = Router();

router.get('/', async (req, res) => {
  const filter = {};
  if (req.query.type) filter.type = req.query.type;
  if (req.query.productId) filter.productId = req.query.productId;
  const movements = await Movement.find(filter).sort({ _id: -1 }).limit(500);
  res.json(movements);
});

// Stock in, stock out, or transfer between warehouses
router.post('/', async (req, res) => {
  const { type, productId, warehouseId, toWarehouseId, qty, note = '' } = req.body || {};
  const units = Number(qty);

  if (!['in', 'out', 'transfer'].includes(type)) throw httpError(400, 'Invalid movement type.');
  if (!productId) throw httpError(400, 'Select a product.');
  if (!warehouseId) throw httpError(400, 'Select a warehouse.');
  if (!Number.isInteger(units) || units <= 0) throw httpError(400, 'Quantity must be a whole number above 0.');
  if (type === 'transfer' && (!toWarehouseId || toWarehouseId === warehouseId)) {
    throw httpError(400, 'Choose two different warehouses for a transfer.');
  }
  if (!(await Product.exists({ _id: productId }))) throw httpError(400, 'Unknown product.');
  if (!(await Warehouse.exists({ _id: warehouseId }))) throw httpError(400, 'Unknown warehouse.');
  if (type === 'transfer' && !(await Warehouse.exists({ _id: toWarehouseId }))) {
    throw httpError(400, 'Unknown destination warehouse.');
  }

  if (type === 'in') {
    await addStock(productId, warehouseId, units);
  } else if (type === 'out') {
    await takeStock(productId, warehouseId, units);
  } else {
    await takeStock(productId, warehouseId, units);
    try {
      await addStock(productId, toWarehouseId, units);
    } catch (err) {
      await addStock(productId, warehouseId, units); // put the units back if the destination fails
      throw err;
    }
  }

  const movement = await logMovement({
    type,
    productId,
    warehouseId,
    toWarehouseId: type === 'transfer' ? toWarehouseId : null,
    qty: units,
    note,
  });
  res.status(201).json({ id: String(movement._id) });
});

export default router;
