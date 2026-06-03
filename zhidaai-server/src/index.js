require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config');
const { initDb } = require('./db/init');

const app = express();
app.use(cors({ origin: ['https://zhidaai.site', 'http://zhidaai.site', 'http://localhost:3000'] }));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// Static files - recipe images
app.use('/images', express.static(path.resolve(__dirname, '../../家庭菜谱')));
app.use('/uploads', express.static(path.join(__dirname, '../data/uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/recipes', require('./routes/recipes'));
app.use('/api/families', require('./routes/families'));
app.use('/api/ingredients', require('./routes/ingredients'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/menus', require('./routes/menus'));
app.use('/api/shopping-list', require('./routes/shopping-list'));
app.use('/api/favorites', require('./routes/favorites'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: '服务器内部错误' });
});

async function start() {
  initDb();
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`[zhidaai-server] running on http://0.0.0.0:${config.port}`);
  });
}

start().catch(err => {
  console.error('Failed to start:', err);
  process.exit(1);
});
