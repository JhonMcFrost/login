const { findUserByUsername } = require('../models/userModel');
const bcrypt = require('bcrypt');
const { log } = require('../utils/logger');
const xss = require('xss'); // Add this line

const login = async (req, res) => {
  // Sanitize input to prevent XSS
  const username = xss(req.body.username);
  const password = xss(req.body.password);
  const ip = req.ip;
  if (!username || !password) {
    log(`Failed login attempt from ${ip}: Missing credentials`);
    return res.status(400).json({ error: 'Username and password are required.' });
  }
  try {
    const user = await findUserByUsername(username);
    if (!user) {
      log(`Failed login attempt for username "${username}" from ${ip}: User not found`);
      return res.status(401).json({ error: 'Invalid username or password.' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      log(`Failed login attempt for username "${username}" from ${ip}: Wrong password`);
      return res.status(401).json({ error: 'Invalid username or password.' });
    }
    req.session.userId = user.id;
    log(`Successful login for username "${username}" from ${ip}`);
    res.json({ message: 'Login successful.' });
  } catch (err) {
    log(`Error during login for username "${username}" from ${ip}: ${err.message}`);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = {
  login,
};