const teamService = require('../services/team.service');

/**
 * Create a new team
 */
const createTeam = async (req, res) => {
  try {
    const team = await teamService.createTeam(req.body, req.user.id);

    res.status(201).json({
      success: true,
      message: 'Team created successfully',
      data: team
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: err.message
    });
  }
};

/**
 * Get all teams
 */
const getAllTeams = async (req, res) => {
  try {
    const teams = await teamService.getAllTeams();

    res.status(200).json({
      success: true,
      data: teams
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: err.message
    });
  }
};

/**
 * Get a team by ID
 */
const getTeamById = async (req, res) => {
  try {
    const team = await teamService.getTeamById(req.params.id);

    res.status(200).json({
      success: true,
      data: team
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: err.message
    });
  }
};

/**
 * Get my teams (teams I'm part of)
 */
const getMyTeams = async (req, res) => {
  try {
    const teams = await teamService.getMyTeams(req.user.id);

    res.status(200).json({
      success: true,
      data: teams
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: err.message
    });
  }
};

/**
 * Join a team
 */
const joinTeam = async (req, res) => {
  try {
    const team = await teamService.joinTeam(req.body.teamId, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Joined team successfully',
      data: team
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: err.message
    });
  }
};

/**
 * Leave a team
 */
const leaveTeam = async (req, res) => {
  try {
    await teamService.leaveTeam(req.params.teamId, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Left team successfully'
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: err.message
    });
  }
};

/**
 * Add a member to a team
 */
const addMember = async (req, res) => {
  try {
    const team = await teamService.addMember(req.params.teamId, req.body.userId, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Member added successfully',
      data: team
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: err.message
    });
  }
};

/**
 * Remove a member from a team
 */
const removeMember = async (req, res) => {
  try {
    await teamService.removeMember(req.params.teamId, req.params.userId, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Member removed successfully'
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: err.message
    });
  }
};

/**
 * Get all tasks for a team
 */
const getTeamTasks = async (req, res) => {
  try {
    const tasks = await teamService.getTeamTasks(req.params.teamId, req.user.id, req.query);

    res.status(200).json({
      success: true,
      data: tasks
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: err.message
    });
  }
};

/**
 * Update a team
 */
const updateTeam = async (req, res) => {
  try {
    const team = await teamService.updateTeam(req.params.teamId, req.body, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Team updated successfully',
      data: team
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: err.message
    });
  }
};

/**
 * Delete a team
 */
const deleteTeam = async (req, res) => {
  try {
    await teamService.deleteTeam(req.params.teamId, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Team deleted successfully'
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: err.message
    });
  }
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
