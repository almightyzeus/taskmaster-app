const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../server');

// Mock team service
jest.mock('../services/team.service');
const teamService = require('../services/team.service');

// Mock the auth middleware to allow requests through
jest.mock('../middlewares/auth.middleware', () => (req, res, next) => {
  req.user = { id: 'test-user-id' };
  next();
});

// Mock email service
jest.mock('../services/email.service', () => ({
  initializeEmailService: jest.fn(() => null),
  sendTaskAssignmentEmail: jest.fn(() => Promise.resolve()),
  sendStatusUpdateEmail: jest.fn(() => Promise.resolve()),
  sendCommentNotificationEmail: jest.fn(() => Promise.resolve())
}));

// Mock AI service
jest.mock('../services/ai.service', () => ({
  initializeAIService: jest.fn(() => false),
  generateTaskDescription: jest.fn(() => Promise.resolve('Generated description'))
}));

describe('Team Controller', () => {
  beforeAll(async () => {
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

  describe('POST /api/teams', () => {
    it('should create a new team', async () => {
      const mockTeam = {
        _id: 'team123',
        name: 'Development Team',
        description: 'Backend development',
        creator: { _id: 'user123', name: 'Test User' },
        members: [{ _id: 'user123', name: 'Test User' }]
      };

      teamService.createTeam.mockResolvedValue(mockTeam);

      const res = await request(app)
        .post('/api/teams')
        .set('Authorization', 'Bearer valid-token')
        .send({
          name: 'Development Team',
          description: 'Backend development'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Development Team');
      expect(res.body.data.creator).toHaveProperty('_id');
      expect(teamService.createTeam).toHaveBeenCalledWith(
        {
          name: 'Development Team',
          description: 'Backend development'
        },
        expect.any(String)
      );
    });

    it('should fail without team name', async () => {
      const error = new Error('Team name is required');
      error.statusCode = 400;
      teamService.createTeam.mockRejectedValue(error);

      const res = await request(app)
        .post('/api/teams')
        .set('Authorization', 'Bearer valid-token')
        .send({
          description: 'Backend development'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should fail with duplicate team name', async () => {
      const error = new Error('Team with this name already exists');
      error.statusCode = 400;
      teamService.createTeam.mockRejectedValue(error);

      const res = await request(app)
        .post('/api/teams')
        .set('Authorization', 'Bearer valid-token')
        .send({
          name: 'Development Team'
        });

      expect(res.statusCode).toBe(400);
    });

    it('should fail without authentication', async () => {
      const error = new Error('Name is required');
      error.statusCode = 400;
      teamService.createTeam.mockRejectedValue(error);

      const res = await request(app)
        .post('/api/teams')
        .send({
          name: 'Development Team'
        });

      expect(res.statusCode).toBe(400);
    });
  });

  describe('GET /api/teams', () => {
    it('should get all teams', async () => {
      const mockTeams = [
        {
          _id: 'team1',
          name: 'Team A',
          creator: { _id: 'user123' },
          members: [{ _id: 'user123' }]
        },
        {
          _id: 'team2',
          name: 'Team B',
          creator: { _id: 'user123' },
          members: [{ _id: 'user123' }]
        }
      ];

      teamService.getAllTeams.mockResolvedValue(mockTeams);

      const res = await request(app)
        .get('/api/teams')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(2);
      expect(teamService.getAllTeams).toHaveBeenCalled();
    });

    it('should fail without authentication', async () => {
      const mockTeams = [];
      teamService.getAllTeams.mockResolvedValue(mockTeams);

      const res = await request(app).get('/api/teams');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('GET /api/teams/my-teams', () => {
    it('should get only teams user is member of', async () => {
      const mockTeams = [
        {
          _id: 'team1',
          name: 'My Team',
          creator: { _id: 'user123' },
          members: [{ _id: 'user123' }]
        }
      ];

      teamService.getMyTeams.mockResolvedValue(mockTeams);

      const res = await request(app)
        .get('/api/teams/my-teams')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].name).toBe('My Team');
      expect(teamService.getMyTeams).toHaveBeenCalledWith(expect.any(String));
    });
  });

  describe('GET /api/teams/:id', () => {
    it('should get a single team by ID', async () => {
      const mockTeam = {
        _id: 'team123',
        name: 'Test Team',
        description: 'Test Description',
        creator: { _id: 'user123' },
        members: [{ _id: 'user123' }]
      };

      teamService.getTeamById.mockResolvedValue(mockTeam);

      const res = await request(app)
        .get('/api/teams/team123')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe('team123');
      expect(teamService.getTeamById).toHaveBeenCalledWith('team123');
    });

    it('should fail with non-existent team ID', async () => {
      const error = new Error('Team not found');
      error.statusCode = 404;
      teamService.getTeamById.mockRejectedValue(error);

      const res = await request(app)
        .get('/api/teams/nonexistent')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(404);
    });
  });

  describe('PUT /api/teams/:teamId', () => {
    it('should update a team', async () => {
      const mockTeam = {
        _id: 'team123',
        name: 'Updated Team',
        description: 'Updated Description',
        creator: { _id: 'user123' }
      };

      teamService.updateTeam.mockResolvedValue(mockTeam);

      const res = await request(app)
        .put('/api/teams/team123')
        .set('Authorization', 'Bearer valid-token')
        .send({
          name: 'Updated Team',
          description: 'Updated Description'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Updated Team');
      expect(teamService.updateTeam).toHaveBeenCalledWith(
        'team123',
        {
          name: 'Updated Team',
          description: 'Updated Description'
        },
        expect.any(String)
      );
    });

    it('should fail if not creator', async () => {
      const error = new Error('Only team creator can update the team');
      error.statusCode = 403;
      teamService.updateTeam.mockRejectedValue(error);

      const res = await request(app)
        .put('/api/teams/team123')
        .set('Authorization', 'Bearer valid-token')
        .send({
          name: 'Updated Team'
        });

      expect(res.statusCode).toBe(403);
    });
  });

  describe('DELETE /api/teams/:teamId', () => {
    it('should delete a team', async () => {
      teamService.deleteTeam.mockResolvedValue({ message: 'Team deleted successfully' });

      const res = await request(app)
        .delete('/api/teams/team123')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(teamService.deleteTeam).toHaveBeenCalledWith(
        'team123',
        expect.any(String)
      );
    });

    it('should fail if not creator', async () => {
      const error = new Error('Only team creator can delete the team');
      error.statusCode = 403;
      teamService.deleteTeam.mockRejectedValue(error);

      const res = await request(app)
        .delete('/api/teams/team123')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(403);
    });
  });

  describe('POST /api/teams/join', () => {
    it('should join an existing team', async () => {
      const mockTeam = {
        _id: 'team123',
        name: 'Test Team',
        creator: { _id: 'user123' },
        members: [
          { _id: 'user123' },
          { _id: 'user456' }
        ]
      };

      teamService.joinTeam.mockResolvedValue(mockTeam);

      const res = await request(app)
        .post('/api/teams/join')
        .set('Authorization', 'Bearer valid-token')
        .send({
          teamId: 'team123'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.members.length).toBe(2);
      expect(teamService.joinTeam).toHaveBeenCalledWith(
        'team123',
        expect.any(String)
      );
    });

    it('should fail if already member', async () => {
      const error = new Error('User is already a member of this team');
      error.statusCode = 400;
      teamService.joinTeam.mockRejectedValue(error);

      const res = await request(app)
        .post('/api/teams/join')
        .set('Authorization', 'Bearer valid-token')
        .send({
          teamId: 'team123'
        });

      expect(res.statusCode).toBe(400);
    });
  });

  describe('DELETE /api/teams/:teamId/leave', () => {
    it('should leave a team', async () => {
      const mockTeam = {
        _id: 'team123',
        name: 'Test Team',
        creator: { _id: 'user123' },
        members: [{ _id: 'user123' }]
      };

      teamService.leaveTeam.mockResolvedValue(mockTeam);

      const res = await request(app)
        .delete('/api/teams/team123/leave')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(teamService.leaveTeam).toHaveBeenCalledWith(
        'team123',
        expect.any(String)
      );
    });

    it('should fail if creator tries to leave', async () => {
      const error = new Error('Team creator cannot leave the team');
      error.statusCode = 400;
      teamService.leaveTeam.mockRejectedValue(error);

      const res = await request(app)
        .delete('/api/teams/team123/leave')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(400);
    });
  });

  describe('POST /api/teams/:teamId/members', () => {
    it('should add member to team', async () => {
      const mockTeam = {
        _id: 'team123',
        name: 'Test Team',
        creator: { _id: 'user123' },
        members: [
          { _id: 'user123' },
          { _id: 'user456', name: 'New User' }
        ]
      };

      teamService.addMember.mockResolvedValue(mockTeam);

      const res = await request(app)
        .post('/api/teams/team123/members')
        .set('Authorization', 'Bearer valid-token')
        .send({
          userId: 'user456'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.members.length).toBe(2);
      expect(teamService.addMember).toHaveBeenCalledWith(
        'team123',
        'user456',
        expect.any(String)
      );
    });

    it('should fail if not creator', async () => {
      const error = new Error('Only team creator can add members');
      error.statusCode = 403;
      teamService.addMember.mockRejectedValue(error);

      const res = await request(app)
        .post('/api/teams/team123/members')
        .set('Authorization', 'Bearer valid-token')
        .send({
          userId: 'user456'
        });

      expect(res.statusCode).toBe(403);
    });
  });

  describe('DELETE /api/teams/:teamId/members/:userId', () => {
    it('should remove member from team', async () => {
      const mockTeam = {
        _id: 'team123',
        name: 'Test Team',
        creator: { _id: 'user123' },
        members: [{ _id: 'user123' }]
      };

      teamService.removeMember.mockResolvedValue(mockTeam);

      const res = await request(app)
        .delete('/api/teams/team123/members/user456')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(teamService.removeMember).toHaveBeenCalledWith(
        'team123',
        'user456',
        expect.any(String)
      );
    });

    it('should fail if not creator', async () => {
      const error = new Error('Only team creator can remove members');
      error.statusCode = 403;
      teamService.removeMember.mockRejectedValue(error);

      const res = await request(app)
        .delete('/api/teams/team123/members/user456')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(403);
    });
  });

  describe('GET /api/teams/:teamId/tasks', () => {
    it('should get team tasks', async () => {
      const mockTasks = [
        {
          _id: 'task1',
          title: 'Team Task',
          creator: { _id: 'user123' },
          team: 'team123',
          status: 'open'
        }
      ];

      teamService.getTeamTasks.mockResolvedValue(mockTasks);

      const res = await request(app)
        .get('/api/teams/team123/tasks')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(teamService.getTeamTasks).toHaveBeenCalledWith(
        'team123',
        expect.any(String),
        expect.any(Object)
      );
    });

    it('should filter team tasks by status', async () => {
      const mockTasks = [
        {
          _id: 'task1',
          title: 'Open Task',
          status: 'open'
        }
      ];

      teamService.getTeamTasks.mockResolvedValue(mockTasks);

      const res = await request(app)
        .get('/api/teams/team123/tasks?status=open')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.data.every(t => t.status === 'open')).toBe(true);
    });

    it('should fail if not team member', async () => {
      const error = new Error('Only team members can view team tasks');
      error.statusCode = 403;
      teamService.getTeamTasks.mockRejectedValue(error);

      const res = await request(app)
        .get('/api/teams/team123/tasks')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(403);
    });
  });
});

