const { getDb } = require('../config/database');

class Product {
  static getAll() {
    return new Promise((resolve, reject) => {
      const db = getDb();
      db.all("SELECT * FROM products WHERE available = 1", (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  static findById(id) {
    return new Promise((resolve, reject) => {
      const db = getDb();
      db.get("SELECT * FROM products WHERE id = ? AND available = 1", [id], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  static findByCategory(category) {
    return new Promise((resolve, reject) => {
      const db = getDb();
      db.all("SELECT * FROM products WHERE category = ? AND available = 1", [category], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }
}

module.exports = Product;