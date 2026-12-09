import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import bootstrapRoutes from './routes/bootstrap.js';
import productRoutes from './routes/products.js';
import movementRoutes from './routes/movements.js';
import purchaseOrderRoutes from './routes/purchaseOrders.js';

const app = express();

// CLIENT_ORIGIN can be a comma-separated list, e.g. https://my-app.vercel.app
const origins = process.env.CLIENT_ORIGIN?.split(',').map((o) => o.trim()) ?? ['http://localhost:5173'];
app.use(cors({ origin: origins }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', bootstrapRoutes);
app.use('/api/products', productRoutes);
app.use('/api/movements', movementRoutes);
app.use('/api/purchase-orders', purchaseOrderRoutes);

app.use((req, res) => res.status(404).json({ error: 'Not found.' }));

// One place for all errors
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid id.' });
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: Object.values(err.errors)[0]?.message || 'Invalid data.' });
  }
  if (err.code === 11000) return res.status(409).json({ error: 'That value already exists (SKU or PO number).' });
  console.error(err);
  res.status(500).json({ error: 'Server error. Please try again.' });
});

const PORT = process.env.PORT || 5000;
connectDB(process.env.MONGODB_URI)
  .then(() => app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('Failed to start:', err.message);
    process.exit(1);
  });
