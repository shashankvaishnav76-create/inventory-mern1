import mongoose from 'mongoose';

export async function connectDB(uri) {
  if (!uri) throw new Error('MONGODB_URI is not set. Add it to server/.env');
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}
