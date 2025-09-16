const sqlite3 = require('sqlite3').verbose();
const path = require('path');

let db = null;

const initDatabase = () => {
  const dbPath = path.join(__dirname, '..', 'data', 'store.db');
  db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
      console.error('Error al conectar con la base de datos:', err);
    } else {
      console.log('Conectado a la base de datos SQLite');
      createTables();
    }
  });
};

const createTables = () => {
  // Tabla de productos
  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    category TEXT,
    available INTEGER DEFAULT 1
  )`);

  // Tabla de pedidos
  db.run(`CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT,
    customer_phone TEXT NOT NULL,
    items TEXT NOT NULL,
    total REAL NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
};

const getDb = () => {
  return db;
};

module.exports = {
  initDatabase,
  getDb
};