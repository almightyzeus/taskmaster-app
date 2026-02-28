const Team = require('../models/team.model');
const User = require('../models/user.model');
const Task = require('../models/task.model');

/**
 * Create a new team
 * @param {Object} teamData - { name, description }
 * @param {string} userId - Creator user ID
 * @returns {Promise<Object>} - Created team object
 */
const createTeam = async (teamData, userId) => {
  const { name, description } = teamData;

  // Validate required fields
  if (!name || name.trim() === '') {
    const error = new Error('Team name is required');
    error.statusCode = 400;
    throw error;
  }

  // Check if team name already exists
  const existingTeam = await Team.findOne({ name });
  if (existingTeam) {
    const error = new Error('Team name already exists');
    error.statusCode = 400;
    throw error;
  }

  const team = await Team.create({
    name,
    description: description || '',
    creator: userId,
    members: [userId]
  });

  const populatedTeam = await team.populate([
    { path: 'creator', select: 'name email' },
    { path: 'members', select: 'name email' }
  ]);

  // Add team to creator's teams
  await User.findByIdAndUpdate(userId, { $push: { teams: team._id } });

  return populatedTeam;
};

/**
 * Get all teams
 * @returns {Promise<Array>} - Array of teams
 */
const getAllTeams = async () => {
  const teams = await Team.find()
    .populate('creator', 'name email')
    .populate('members', 'name email')
    .sort({ createdAt: -1 });

  return teams;
};

/**
 * Get a team by ID
 * @param {string} teamId - Team ID
 * @returns {Promise<Object>} - Team object
 */
const getTeamById = async (teamId) => {
  const team = await Team.findById(teamId)
    .populate('creator', 'name email')
    .populate('members', 'name email');

  if (!team) {
    const error = new Error('Team not found');
    error.statusCode = 404;
    throw error;
  }

  return team;
};

/**
 * Get teams the user is a member of
 * @param {string} userId - User ID
 * @returns {Promise<Array>} - Array of teams
 */
const getMyTeams = async (userId) => {
  const teams = await Team.find({ members: userId })
    .populate('creator', 'name email')
    .populate('members', 'name email')
    .sort({ createdAt: -1 });

  return teams;
};

/**
 * Join a team
 * @param {string} teamId - Team ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} - Updated team object
 */
const joinTeam = async (teamId, userId) => {
  if (!teamId) {
    const error = new Error('Team ID is required');
    error.statusCode = 400;
    throw error;
  }

  const team = await Team.findById(teamId);

  if (!team) {
    const error = new Error('Team not found');
    error.statusCode = 404;
    throw error;
  }

  // Check if user is already a member
  if (team.members.includes(userId)) {
    const error = new Error('You are already a member of this team');
    error.statusCode = 400;
    throw error;
  }

  team.members.push(userId);
  await team.save();

  // Add team to user's teams
  await User.findByIdAndUpdate(userId, { $push: { teams: teamId } });

  const populatedTeam = await team.populate('members', 'name email');

  return populatedTeam;
};

/**
 * Leave a team
 * @param {string} teamId - Team ID
 * @param {string} userId - User ID
 * @returns {Promise<void>}
 */
const leaveTeam = async (teamId, userId) => {
  const team = await Team.findById(teamId);

  if (!team) {
    const error = new Error('Team not found');
    error.statusCode = 404;
    throw error;
  }

  // Check if user is the creator
  if (team.creator.toString() === userId) {
    const error = new Error('Creator cannot leave the team. Delete the team instead.');
    error.statusCode = 400;
    throw error;
  }

  // Remove user from team members
  team.members = team.members.filter(id => id.toString() !== userId);
  await team.save();

  // Remove team from user's teams
  await User.findByIdAndUpdate(userId, { $pull: { teams: teamId } });
};

/**
 * Add a member to a team
 * @param {string} teamId - Team ID
 * @param {string} userId - User ID to add
 * @param {string} creatorId - Current user ID (must be creator)
 * @returns {Promise<Object>} - Updated team object
 */
const addMember = async (teamId, userId, creatorId) => {
  if (!userId) {
    const error = new Error('User ID is required');
    error.statusCode = 400;
    throw error;
  }

  const team = await Team.findById(teamId);

  if (!team) {
    const error = new Error('Team not found');
    error.statusCode = 404;
    throw error;
  }

  // Check if user is team creator
  if (team.creator.toString() !== creatorId) {
    const error = new Error('Only team creator can add members');
    error.statusCode = 403;
    throw error;
  }

  // Check if user exists
  const user = await User.findById(userId);
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  // Check if user is already a member
  if (team.members.includes(userId)) {
    const error = new Error('User is already a member of this team');
    error.statusCode = 400;
    throw error;
  }

  team.members.push(userId);
  await team.save();

  // Add team to user's teams
  await User.findByIdAndUpdate(userId, { $push: { teams: teamId } });

  const populatedTeam = await team.populate('members', 'name email');

  return populatedTeam;
};

/**
 * Remove a member from a team
 * @param {string} teamId - Team ID
 * @param {string} userId - User ID to remove
 * @param {string} creatorId - Current user ID (must be creator)
 * @returns {Promise<void>}
 */
const removeMember = async (teamId, userId, creatorId) => {
  const team = await Team.findById(teamId);

  if (!team) {
    const error = new Error('Team not found');
    error.statusCode = 404;
    throw error;
  }

  // Check if user is team creator
  if (team.creator.toString() !== creatorId) {
    const error = new Error('Only team creator can remove members');
    error.statusCode = 403;
    throw error;
  }

  // Check if user is a member
  if (!team.members.includes(userId)) {
    const error = new Error('User is not a member of this team');
    error.statusCode = 400;
    throw error;
  }

  team.members = team.members.filter(id => id.toString() !== userId);
  await team.save();

  // Remove team from user's teams
  await User.findByIdAndUpdate(userId, { $pull: { teams: teamId } });
};

/**
 * Get all tasks for a team
 * @param {string} teamId - Team ID
 * @param {string} userId - Current user ID (must be member)
 * @param {Object} filters - { status, priority, assignedTo, search }
 * @returns {Promise<Array>} - Array of tasks
 */
const getTeamTasks = async (teamId, userId, filters) => {
  const { status, priority, assignedTo, search } = filters;

  const team = await Team.findById(teamId);

  if (!team) {
    const error = new Error('Team not found');
    error.statusCode = 404;
    throw error;
  }

  // Check if user is a member
  if (!team.members.includes(userId)) {
    const error = new Error('You are not a member of this team');
    error.statusCode = 403;
    throw error;
  }

  let filter = { team: teamId };

  if (status) {
    filter.status = status;
  }

  if (priority) {
    filter.priority = priority;
  }

  if (assignedTo) {
    filter.assignedTo = assignedTo;
  }

  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  const tasks = await Task.find(filter)
    .populate('creator', 'name email')
    .populate('assignedTo', 'name email')
    .sort({ createdAt: -1 });

  return tasks;
};

/**
 * Update a team
 * @param {string} teamId - Team ID
 * @param {Object} updates - { name, description }
 * @param {string} userId - Current user ID (must be creator)
 * @returns {Promise<Object>} - Updated team object
 */
const updateTeam = async (teamId, updates, userId) => {
  const { name, description } = updates;

  const team = await Team.findById(teamId);

  if (!team) {
    const error = new Error('Team not found');
    error.statusCode = 404;
    throw error;
  }

  // Check if user is team creator
  if (team.creator.toString() !== userId) {
    const error = new Error('Only team creator can update the team');
    error.statusCode = 403;
    throw error;
  }

  if (name) team.name = name;
  if (description !== undefined) team.description = description;

  await team.save();

  const populatedTeam = await team.populate('members', 'name email');

  return populatedTeam;
};

/**
 * Delete a team
 * @param {string} teamId - Team ID
 * @param {string} userId - Current user ID (must be creator)
 * @returns {Promise<void>}
 */
const deleteTeam = async (teamId, userId) => {
  const team = await Team.findById(teamId);

  if (!team) {
    const error = new Error('Team not found');
    error.statusCode = 404;
    throw error;
  }

  // Check if user is team creator
  if (team.creator.toString() !== userId) {
    const error = new Error('Only team creator can delete the team');
    error.statusCode = 403;
    throw error;
  }

  // Remove team from all members
  await User.updateMany(
    { _id: { $in: team.members } },
    { $pull: { teams: teamId } }
  );

  // Delete all tasks associated with this team
  await Task.deleteMany({ team: teamId });

  await Team.findByIdAndDelete(teamId);
};

module.exports = {
  createTeam,
  getAllTeams,
  getTeamById,
  getMyTeams,
  joinTeam,
  leaveTeam,
  addMember,
  removeMember,
  getTeamTasks,
  updateTeam,
  deleteTeam
};
