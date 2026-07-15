// This is the entry point of our backend. Running "node server.js" starts
// everything from here.

const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

// Load variables from the .env file into process.env
dotenv.config();

// Connect to MongoDB (defined in config/db.js)
connectDB();

const app = express();

// ── MIDDLEWARE ──────────────────────────────────────────────
// cors() allows our React frontend (running on a different port) to make
// requests to this backend. Without this, the browser blocks the requests.
app.use(cors());

// express.json() lets us read JSON data sent in the body of a request
// (e.g. when the frontend sends { email, password } to /api/auth/login)
app.use(express.json());

// ── ROUTES ───────────────────────────────────────────────────
// Each of these lines says: "any request starting with this path,
// hand it off to this router file to handle."
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/activity', require('./routes/activityRoutes'));
app.use('/api/inventory', require('./routes/inventoryRoutes'));
app.use('/api/suppliers', require('./routes/supplierRoutes'));
app.use('/api/sales', require('./routes/salesRoutes'));
app.use('/api/expenses', require('./routes/expenseRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/pl', require('./routes/plRoutes'));

// Simple test route to confirm the server is alive
app.get('/', (req, res) => {
  res.send('Business Portal API is running...');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
