import { Router } from 'express';
import { Warehouse, Supplier, Product, Movement, PurchaseOrder } from '../models/index.js';

const router = Router();

// One call that loads everything the dashboard needs
router.get('/bootstrap', async (req, res) => {
  const [warehouses, suppliers, products, movements, purchaseOrders] = await Promise.all([
    Warehouse.find().sort({ name: 1 }),
    Supplier.find().sort({ name: 1 }),
    Product.find().sort({ name: 1 }),
    Movement.find().sort({ _id: -1 }).limit(200),
    PurchaseOrder.find().sort({ _id: -1 }),
  ]);
  res.set('Cache-Control', 'no-store').json({ warehouses, suppliers, products, movements, purchaseOrders });
});

export default router;
