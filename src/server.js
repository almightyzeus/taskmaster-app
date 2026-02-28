require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const connectDB = require('./config/db');
const { initializeEmailService } = require('./services/email.service');
const { initializeAIService } = require('./services/ai.service');

const authRoutes = require('./routes/auth.routes');
const taskRoutes = require('./routes/task.routes');
const teamRoutes = require('./routes/team.routes');

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

// DB Connection - skip in test environment
if (process.env.NODE_ENV !== 'test') {
  connectDB();
}

// Initialize services
initializeEmailService();
initializeAIService();

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/teams', teamRoutes);

// Health Check
app.get('/', (req, res) => {
  res.json({
    message: 'TaskMaster API running',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

const PORT = process.env.PORT || 5000;

// Only start server if not in test environment
if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => console.log(`🚀 TaskMaster API running on port ${PORT}`));
}

module.exports = app;
