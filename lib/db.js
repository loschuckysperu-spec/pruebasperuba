const mongoose = require('mongoose');

// Cuando tengas tu URI de MongoDB, se coloca aquí para no configurar Vercel.
const MONGODB_URI_IN_CODE = 'mongodb+srv://panel:imagenfekas@cluster0.mjwy0tl.mongodb.net/?appName=Cluster0';
const MONGODB_DB_IN_CODE = 'GersonDB';

const globalCache = global.__mongooseCache || (global.__mongooseCache = {
  connection: null,
  promise: null
});

async function connectDatabase() {
  if (globalCache.connection) return globalCache.connection;

  const uri = MONGODB_URI_IN_CODE || process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('Falta colocar la conexión de MongoDB en lib/db.js.');
  }

  if (!globalCache.promise) {
    globalCache.promise = mongoose.connect(uri, {
      dbName: MONGODB_DB_IN_CODE || process.env.MONGODB_DB || 'GersonDB',
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 5
    });
  }

  try {
    globalCache.connection = await globalCache.promise;
    return globalCache.connection;
  } catch (error) {
    globalCache.promise = null;
    throw error;
  }
}

module.exports = { connectDatabase };
