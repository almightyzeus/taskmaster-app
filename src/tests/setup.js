// Test setup file
const mongoose = require('mongoose');

// Mock environment variables for tests
process.env.JWT_SECRET = 'test_jwt_secret_key';
process.env.MONGO_URI = 'mongodb://localhost:27017/taskmaster-test';
process.env.NODE_ENV = 'test';

// Global test timeout
jest.setTimeout(10000);

// Close MongoDB connection after all tests
afterAll(async () => {
  await mongoose.disconnect();
});
