const db = require('../db');

const findUserByUsername = (username) => {
  return new Promise((resolve, reject) => {
    const sql = `SELECT * FROM users WHERE username = ?`;
    db.get(sql, [username], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
};

const createUser = (firstname, lastname, username, password) => {
  return new Promise((resolve, reject) => {
    const sql = `INSERT INTO users (firstname, lastname, username, password) VALUES (?, ?, ?, ?)`;
    db.run(sql, [firstname, lastname, username, password], function(err) {
      if (err) return reject(err);
      resolve({ id: this.lastID, firstname, lastname, username, password });
    });
  });
};

module.exports = {
  findUserByUsername,
  createUser,
};