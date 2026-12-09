import { Product, Movement } from '../models/index.js';

export const today = () => new Date().toISOString().slice(0, 10);

export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Add units to a warehouse (creates the warehouse key if it is new)
export async function addStock(productId, warehouseId, qty) {
  const res = await Product.updateOne({ _id: productId }, { $inc: { [`stock.${warehouseId}`]: qty } });
  if (res.matchedCount === 0) throw httpError(404, 'Product not found.');
}

// Take units only if the warehouse has enough. The check and the update happen in one
// atomic database operation, so two requests cannot take the same units.
export async function takeStock(productId, warehouseId, qty) {
  const field = `stock.${warehouseId}`;
  const res = await Product.updateOne(
    { _id: productId, [field]: { $gte: qty } },
    { $inc: { [field]: -qty } }
  );
  if (res.matchedCount === 0) {
    const exists = await Product.exists({ _id: productId });
    if (!exists) throw httpError(404, 'Product not found.');
    throw httpError(409, 'Not enough stock in that warehouse.');
  }
}

export function logMovement(data) {
  return Movement.create({ ...data, date: today() });
}
