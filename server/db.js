import mongoose from 'mongoose';

// Cache the connection across serverless invocations.
const cached = globalThis.__pfMongo || (globalThis.__pfMongo = { conn: null, promise: null });

export const hasDb = () => Boolean(process.env.MONGODB_URI);

export async function connectDB() {
  if (!hasDb()) return null;
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(process.env.MONGODB_URI, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 8000,
    });
  }
  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }
  return cached.conn;
}
