const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../server');

// Mock auth service
jest.mock('../services/auth.service');
const authService = require('../services/auth.service');

// Mock the email service
jest.mock('../services/email.service', () => ({
  initializeEmailService: jest.fn(() => null),
  sendTaskAssignmentEmail: jest.fn(() => Promise.resolve()),
  sendCommentNotificationEmail: jest.fn(() => Promise.resolve()),
  sendStatusUpdateEmail: jest.fn(() => Promise.resolve())
}));

// Mock the AI service
jest.mock('../services/ai.service', () => ({
  initializeAIService: jest.fn(() => false),
  generateTaskDescription: jest.fn(() => Promise.resolve('Generated description'))
}));

// Generate a test token
const testToken = jwt.sign({ id: 'test-user-id' }, process.env.JWT_SECRET, { expiresIn: '7d' });

describe('Authentication Controller', () => {
  beforeAll(async () => {
    // Connect to test database
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_URI);
    }
  });

  beforeEach(async () => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user with valid data', async () => {
      const mockUser = {
        _id: 'user123',
        name: 'John Doe',
        email: 'john@example.com',
        phone: null,
        teams: []
      };

      authService.registerUser.mockResolvedValue({
        user: mockUser,
        token: 'mock-token-123'
      });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toHaveProperty('_id');
      expect(res.body.data.user.email).toBe('john@example.com');
      expect(res.body.data).toHaveProperty('token');
      expect(authService.registerUser).toHaveBeenCalledWith({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123'
      });
    });

    it('should fail with missing required fields', async () => {
      const error = new Error('Name, email, and password are required');
      error.statusCode = 400;
      authService.registerUser.mockRejectedValue(error);

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com'
          // missing password
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('required');
    });

    it('should fail with duplicate email', async () => {
      const error = new Error('User already exists with this email');
      error.statusCode = 400;
      authService.registerUser.mockRejectedValue(error);

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Jane Doe',
          email: 'john@example.com',
          password: 'password456'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('already exists');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login with correct credentials', async () => {
      const mockUser = {
        _id: 'user123',
        name: 'John Doe',
        email: 'john@example.com',
        teams: []
      };

      authService.loginUser.mockResolvedValue({
        user: mockUser,
        token: 'mock-token-123'
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
      expect(res.body.data.user.email).toBe('john@example.com');
      expect(authService.loginUser).toHaveBeenCalledWith({
        email: 'john@example.com',
        password: 'password123'
      });
    });

    it('should fail with invalid email', async () => {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      authService.loginUser.mockRejectedValue(error);

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'wrong@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should fail with invalid password', async () => {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      authService.loginUser.mockRejectedValue(error);

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: 'wrongpassword'
        });

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should fail with missing credentials', async () => {
      const error = new Error('Email and password are required');
      error.statusCode = 400;
      authService.loginUser.mockRejectedValue(error);

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@example.com'
          // missing password
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should return valid JWT token', async () => {
      const mockUser = {
        _id: 'user123',
        name: 'John Doe',
        email: 'john@example.com',
        teams: []
      };

      authService.loginUser.mockResolvedValue({
        user: mockUser,
        token: 'mock-token-123'
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.token).toBe('mock-token-123');
    });
  });

  describe('GET /api/auth/profile', () => {
    it('should get user profile with valid token', async () => {
      const mockUser = {
        _id: 'user123',
        name: 'John Doe',
        email: 'john@example.com',
        bio: 'Test bio',
        teams: []
      };

      authService.getUserProfile.mockResolvedValue(mockUser);

      const res = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${testToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe('john@example.com');
      expect(res.body.data.name).toBe('John Doe');
      expect(authService.getUserProfile).toHaveBeenCalledWith(expect.any(String));
    });

    it('should fail without authentication token', async () => {
      const res = await request(app).get('/api/auth/profile');

      expect(res.statusCode).toBe(401);
    });

    it('should fail with invalid token', async () => {
      const res = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalid_token');

      expect(res.statusCode).toBe(401);
    });

    it('should fail with non-existent user', async () => {
      const error = new Error('User not found');
      error.statusCode = 404;
      authService.getUserProfile.mockRejectedValue(error);

      const res = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${testToken}`);

      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('PUT /api/auth/profile', () => {
    it('should update user profile', async () => {
      const mockUser = {
        _id: 'user123',
        name: 'Jane Doe',
        email: 'john@example.com',
        bio: 'Updated bio',
        phone: '+1234567890',
        teams: []
      };

      authService.updateUserProfile.mockResolvedValue(mockUser);

      const res = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          name: 'Jane Doe',
          bio: 'Updated bio',
          phone: '+1234567890'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Jane Doe');
      expect(res.body.data.bio).toBe('Updated bio');
      expect(authService.updateUserProfile).toHaveBeenCalledWith(
        expect.any(String),
        {
          name: 'Jane Doe',
          bio: 'Updated bio',
          phone: '+1234567890'
        }
      );
    });

    it('should fail without authentication', async () => {
      const res = await request(app)
        .put('/api/auth/profile')
        .send({
          name: 'Jane Doe'
        });

      expect(res.statusCode).toBe(401);
    });

    it('should fail with non-existent user', async () => {
      const error = new Error('User not found');
      error.statusCode = 404;
      authService.updateUserProfile.mockRejectedValue(error);

      const res = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          name: 'Jane Doe'
        });

      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('PUT /api/auth/change-password', () => {
    it('should change password with correct old password', async () => {
      authService.changeUserPassword.mockResolvedValue({
        message: 'Password changed successfully'
      });

      const res = await request(app)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          oldPassword: 'password123',
          newPassword: 'newpassword123'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(authService.changeUserPassword).toHaveBeenCalledWith(
        expect.any(String),
        {
          oldPassword: 'password123',
          newPassword: 'newpassword123'
        }
      );
    });

    it('should fail with incorrect old password', async () => {
      const error = new Error('Incorrect password');
      error.statusCode = 401;
      authService.changeUserPassword.mockRejectedValue(error);

      const res = await request(app)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          oldPassword: 'wrongpassword',
          newPassword: 'newpassword123'
        });

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should fail without authentication', async () => {
      const res = await request(app)
        .put('/api/auth/change-password')
        .send({
          oldPassword: 'password123',
          newPassword: 'newpassword123'
        });

      expect(res.statusCode).toBe(401);
    });

    it('should fail with non-existent user', async () => {
      const error = new Error('User not found');
      error.statusCode = 404;
      authService.changeUserPassword.mockRejectedValue(error);

      const res = await request(app)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          oldPassword: 'password123',
          newPassword: 'newpassword123'
        });

      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
