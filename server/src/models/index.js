import mongoose from 'mongoose';

const { Schema, model } = mongoose;

// Output shape for the React app: _id becomes id, Maps become plain objects
const toJSONOptions = {
  virtuals: true,
  versionKey: false,
  flattenMaps: true,
  transform(doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
};

const warehouseSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: 1 },
  },
  { toJSON: toJSONOptions }
);

const supplierSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    contact: { type: String, default: '' },
  },
  { toJSON: toJSONOptions }
);

const productSchema = new Schema(
  {
    sku: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: ['Electronics', 'Food', 'Office'], required: true },
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true },
    unitCost: { type: Number, default: 0, min: 0 },
    reorderLevel: { type: Number, default: 0, min: 0 },
    // warehouse _id (string) -> units on hand in that warehouse
    stock: { type: Map, of: { type: Number, min: 0 }, default: {} },
  },
  { toJSON: toJSONOptions }
);

const movementSchema = new Schema(
  {
    type: { type: String, enum: ['in', 'out', 'transfer'], required: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    toWarehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse', default: null },
    qty: { type: Number, required: true, min: 1 },
    note: { type: String, default: '' },
    date: { type: String, required: true }, // YYYY-MM-DD
  },
  { toJSON: toJSONOptions }
);

const poLineSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const purchaseOrderSchema = new Schema(
  {
    number: { type: String, required: true, unique: true },
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true },
    status: { type: String, enum: ['Pending', 'Received'], default: 'Pending' },
    createdAt: { type: String, required: true }, // YYYY-MM-DD
    receivedAt: { type: String, default: null },
    lines: {
      type: [poLineSchema],
      validate: { validator: (v) => v.length > 0, message: 'A purchase order needs at least one line.' },
    },
  },
  { toJSON: toJSONOptions }
);

export const Warehouse = model('Warehouse', warehouseSchema);
export const Supplier = model('Supplier', supplierSchema);
export const Product = model('Product', productSchema);
export const Movement = model('Movement', movementSchema);
export const PurchaseOrder = model('PurchaseOrder', purchaseOrderSchema);
