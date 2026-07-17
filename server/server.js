require('dotenv').config();

const http = require('http');
const connectDB = require('./config/db');
const app = require('./app');
const { initSocket } = require('./services/socketService');
const { initCronJobs } = require('./services/cronService');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  // Connect MongoDB
  await connectDB();

  // Redis connects automatically when imported in controllers
  // No need to call anything here

  // Create HTTP server
  const server = http.createServer(app);

  // Initialize Socket.IO
  const io = initSocket(server);

  // Initialize Cron Jobs
  initCronJobs(io);

  // Start listening
  server.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
    console.log('✅ Socket.IO initialized');
    console.log('✅ Cron jobs initialized');
  });
};

startServer();