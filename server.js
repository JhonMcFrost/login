require('dotenv').config();
const csurf = require('csurf');
const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const FacebookStrategy = require('passport-facebook').Strategy;
const db = require('./db');
const { findUserByUsername, createUser } = require('./models/userModel');
const { login } = require('./controllers/userCon');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = 3000;

app.use(bodyParser.json());

// Session setup
app.use(session({ secret: 'your-secret', resave: false, saveUninitialized: true }));
app.use(passport.initialize());
app.use(passport.session());
app.use(csurf());

// Endpoint to provide CSRF token to clients
app.get('/csrf-token', (req, res) => {
  res.json({ csrfToken: req.csrfToken() });
});

// Error handler for CSRF errors
app.use((err, req, res, next) => {
  if (err.code === 'EBADCSRFTOKEN') {
    return res.status(403).json({ error: 'Invalid CSRF token.' });
  }
  next(err);
});

// Serialize user
passport.serializeUser((user, done) => {
  done(null, user.id);
});
passport.deserializeUser((id, done) => {
  db.get('SELECT * FROM users WHERE id = ?', [id], (err, user) => {
    done(err, user);
  });
});

// Google Strategy
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: '/auth/google/callback',
}, async (accessToken, refreshToken, profile, done) => {
  const username = profile.emails[0].value;
  const firstname = profile.name.givenName || '';
  const lastname = profile.name.familyName || '';
  let user = await findUserByUsername(username);
  if (!user) {
    user = await createUser(firstname, lastname, username, ''); // password is empty or you can flag as "google user"
  }
  return done(null, user);
}));

// Facebook Strategy
passport.use(new FacebookStrategy({
  clientID: process.env.FACEBOOK_APP_ID,
  clientSecret: process.env.FACEBOOK_APP_SECRET,
  callbackURL: '/auth/facebook/callback',
  profileFields: ['id', 'emails', 'name']
}, async (accessToken, refreshToken, profile, done) => {
  const username = profile.emails && profile.emails[0] ? profile.emails[0].value : profile.id;
  const firstname = profile.name.givenName || '';
  const lastname = profile.name.familyName || '';
  let user = await findUserByUsername(username);
  if (!user) {
    user = await createUser(firstname, lastname, username, ''); // Password is empty or flag as "facebook user"
  }
  return done(null, user);
}));

// Rate limiter for login route
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 login requests per windowMs
  message: { error: 'Too many login attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Only login routes (local and social)
app.post('/login', loginLimiter, login);

app.get('/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'] }));

app.get('/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/' }),
  (req, res) => {
    res.send('Google signup/login successful!');
  });

app.get('/auth/facebook',
  passport.authenticate('facebook', { scope: ['email'] }));

app.get('/auth/facebook/callback',
  passport.authenticate('facebook', { failureRedirect: '/' }),
  (req, res) => {
    res.send('Facebook signup/login successful!');
  });

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});