const express = require('express');
const router = express.Router();
const teamController = require('../controllers/team.controller');
const authMiddleware = require('../middlewares/auth.middleware');

// All routes are protected
router.use(authMiddleware);

// Team CRUD operations
router.post('/', teamController.createTeam);
router.get('/', teamController.getAllTeams);
router.get('/my-teams', teamController.getMyTeams);
router.get('/:id', teamController.getTeamById);
router.put('/:teamId', teamController.updateTeam);
router.delete('/:teamId', teamController.deleteTeam);

// Team member operations
router.post('/join', teamController.joinTeam);
router.delete('/:teamId/leave', teamController.leaveTeam);
router.post('/:teamId/members', teamController.addMember);
router.delete('/:teamId/members/:userId', teamController.removeMember);

// Team tasks
router.get('/:teamId/tasks', teamController.getTeamTasks);

module.exports = router;
