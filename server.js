const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Rate limiting (20 requests per minute per IP)
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 20,
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

// Import routes
const aiRoutes = require('./routes/ai');
const ocrRoutes = require('./routes/ocr');

// Mount routes
app.use('/api/ai', aiRoutes);
app.use('/api/ocr', ocrRoutes);

// Health check
app.get('/', (req, res) => res.send('UltraTools Hub Backend Running'));

app.listen(port, () => {
  console.log(`Backend running on http://localhost:${port}`);
});