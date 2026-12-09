import { Router } from 'express';
import { PurchaseOrder, Supplier } from '../models/index.js';
import { addStock, httpError, logMovement, today } from '../services/stock.js';

const router = Router();

router.get('/', async (req, res) => {
  const orders = await PurchaseOrder.find().sort({ _id: -1 });
  res.json(orders);
});

router.post('/', async (req, res) => {
  const { supplierId, lines = [] } = req.body || {};
  const valid = lines
    .filter((l) => l.productId && Number.isInteger(Number(l.qty)) && Number(l.qty) > 0)
    .map((l) => ({ productId: l.productId, qty: Number(l.qty) }));

  if (!supplierId) throw httpError(400, 'Select a supplier.');
  if (valid.length === 0) throw httpError(400, 'Add at least one line with a product and quantity.');
  if (!(await Supplier.exists({ _id: supplierId }))) throw httpError(400, 'Unknown supplier.');

  const count = await PurchaseOrder.countDocuments();
  const po = await PurchaseOrder.create({
    number: `PO-${1001 + count}`,
    supplierId,
    status: 'Pending',
    createdAt: today(),
    lines: valid,
  });
  res.status(201).json({ id: String(po._id), number: po.number });
});

// Receiving = stock in for every line, and the order is marked Received
router.post('/:id/receive', async (req, res) => {
  const { warehouseId } = req.body || {};
  if (!warehouseId) throw httpError(400, 'Select a warehouse to receive into.');

  // Flip the status first (only if still Pending), so the same order cannot be received twice
  const po = await PurchaseOrder.findOneAndUpdate(
    { _id: req.params.id, status: 'Pending' },
    { status: 'Received', receivedAt: today() },
    { new: false }
  );
  if (!po) {
    const exists = await PurchaseOrder.exists({ _id: req.params.id });
    throw exists ? httpError(409, 'This order is not pending.') : httpError(404, 'Purchase order not found.');
  }

  for (const line of po.lines) {
    await addStock(line.productId, warehouseId, line.qty);
    await logMovement({
      type: 'in',
      productId: line.productId,
      warehouseId,
      qty: line.qty,
      note: `Received ${po.number}`,
    });
  }
  res.json({ ok: true });
});

export default router;
