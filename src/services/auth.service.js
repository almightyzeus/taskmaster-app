const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

/**
 * Register a new user
 * @param {Object} userData - { name, email, password, phone }
 * @returns {Promise<Object>} - { user, token }
 * @throws {Error} - If validation fails or user already exists
 */
const registerUser = async (userData) => {
  const { name, email, password, phone } = userData;

  // Validate required fields
  if (!name || !email || !password) {
    const error = new Error('Name, email, and password are required');
    error.statusCode = 400;
    throw error;
  }

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    const error = new Error('User already exists with this email');
    error.statusCode = 400;
    throw error;
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    phone: phone || null
  });

  // Generate JWT token
  const token = generateToken(user._id);

  return {
    user: user.toObject(),
    token
  };
};

/**
 * Login user
 * @param {Object} credentials - { email, password }
 * @returns {Promise<Object>} - { user, token }
 * @throws {Error} - If credentials are invalid
 */
const loginUser = async (credentials) => {
  const { email, password } = credentials;

  // Validate required fields
  if (!email || !password) {
    const error = new Error('Email and password are required');
    error.statusCode = 400;
    throw error;
  }

  // Find user and select password field
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    const error = new Error('Invalid email or password');
    error.statusCode = 401;
    throw error;
  }

  // Check password
  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    const error = new Error('Invalid email or password');
    error.statusCode = 401;
    throw error;
  }

  // Generate JWT token
  const token = generateToken(user._id);

  const userResponse = user.toObject();
  delete userResponse.password;

  return {
    user: userResponse,
    token
  };
};

/**
 * Get user profile
 * @param {string} userId - User ID
 * @returns {Promise<Object>} - User object
 * @throws {Error} - If user not found
 */
const getUserProfile = async (userId) => {
  const user = await User.findById(userId).populate('teams', 'name description');

  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  return user;
};

/**
 * Update user profile
 * @param {string} userId - User ID
 * @param {Object} updates - { name, phone, avatar, bio }
 * @returns {Promise<Object>} - Updated user object
 * @throws {Error} - If user not found
 */
const updateUserProfile = async (userId, updates) => {
  const { name, phone, avatar, bio } = updates;

  let user = await User.findById(userId);

  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  // Update fields
  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (avatar !== undefined) user.avatar = avatar;
  if (bio !== undefined) user.bio = bio;

  await user.save();

  return user;
};

/**
 * Change user password
 * @param {string} userId - User ID
 * @param {Object} passwords - { oldPassword, newPassword }
 * @returns {Promise<void>}
 * @throws {Error} - If password verification fails
 */
const changeUserPassword = async (userId, passwords) => {
  const { oldPassword, newPassword } = passwords;

  // Validate required fields
  if (!oldPassword || !newPassword) {
    const error = new Error('Old password and new password are required');
    error.statusCode = 400;
    throw error;
  }

  const user = await User.findById(userId).select('+password');

  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  // Check old password
  const isMatch = await bcrypt.compare(oldPassword, user.password);

  if (!isMatch) {
    const error = new Error('Old password is incorrect');
    error.statusCode = 401;
    throw error;
  }

  // Hash new password
  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();
};

/**
 * Generate JWT token
 * @param {string} userId - User ID
 * @returns {string} - JWT token
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: '7d'
  });
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  changeUserPassword,
  generateToken
};
