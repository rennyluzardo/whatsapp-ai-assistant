const { getDb } = require('../config/database');
const products = require('../data/products.json');

const db = getDb();

products.forEach(product => {
  db.run(
    `INSERT INTO products (name, description, price, category) VALUES (?, ?, ?, ?)`,
    [product.name, product.description, product.price, product.category]
  );
});