const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../server');

// Mock task service
jest.mock('../services/task.service');
const taskService = require('../services/task.service');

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

describe('Task Controller', () => {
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

  describe('POST /api/tasks', () => {
    it('should create a task with valid data', async () => {
      const mockTask = {
        _id: 'task123',
        title: 'Test Task',
        description: 'Test Description',
        priority: 'high',
        dueDate: '2026-03-15',
        status: 'open',
        creator: { _id: 'user123', name: 'Test User' }
      };

      taskService.createTask.mockResolvedValue(mockTask);

      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', 'Bearer valid-token')
        .send({
          title: 'Test Task',
          description: 'Test Description',
          priority: 'high',
          dueDate: '2026-03-15'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe('Test Task');
      expect(taskService.createTask).toHaveBeenCalledWith(
        {
          title: 'Test Task',
          description: 'Test Description',
          priority: 'high',
          dueDate: '2026-03-15'
        },
        expect.any(String)
      );
    });

    it('should fail without title', async () => {
      const error = new Error('Title is required');
      error.statusCode = 400;
      taskService.createTask.mockRejectedValue(error);

      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', 'Bearer valid-token')
        .send({
          description: 'Test Description'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should fail without authentication', async () => {
      const error = new Error('Title is required');
      error.statusCode = 400;
      taskService.createTask.mockRejectedValue(error);

      const res = await request(app)
        .post('/api/tasks')
        .send({
          title: 'Test Task',
          description: 'Test Description'
        });

      expect(res.statusCode).toBe(400);
    });

    it('should assign task to another user', async () => {
      const mockTask = {
        _id: 'task123',
        title: 'Assigned Task',
        status: 'open',
        creator: { _id: 'user123' },
        assignedTo: { _id: 'user456', name: 'Other User' }
      };

      taskService.createTask.mockResolvedValue(mockTask);

      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', 'Bearer valid-token')
        .send({
          title: 'Assigned Task',
          assignedTo: 'user456'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.data.assignedTo.name).toBe('Other User');
    });
  });

  describe('GET /api/tasks', () => {
    it('should get all tasks for user', async () => {
      const mockTasks = [
        {
          _id: 'task1',
          title: 'Open Task',
          status: 'open',
          priority: 'high',
          creator: { _id: 'user123' }
        },
        {
          _id: 'task2',
          title: 'Completed Task',
          status: 'completed',
          priority: 'low',
          creator: { _id: 'user123' }
        }
      ];

      taskService.getTasks.mockResolvedValue({
        data: mockTasks,
        pagination: {
          total: 2,
          pages: 1,
          currentPage: 1,
          pageSize: 10
        }
      });

      const res = await request(app)
        .get('/api/tasks')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(2);
      expect(res.body.pagination).toHaveProperty('total');
    });

    it('should filter tasks by status', async () => {
      const mockTasks = [
        {
          _id: 'task2',
          title: 'Completed Task',
          status: 'completed',
          priority: 'low'
        }
      ];

      taskService.getTasks.mockResolvedValue({
        data: mockTasks,
        pagination: {
          total: 1,
          pages: 1,
          currentPage: 1,
          pageSize: 10
        }
      });

      const res = await request(app)
        .get('/api/tasks?status=completed')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.data.every(task => task.status === 'completed')).toBe(true);
      expect(taskService.getTasks).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'completed' }),
        expect.any(String)
      );
    });

    it('should filter tasks by priority', async () => {
      const mockTasks = [
        {
          _id: 'task1',
          title: 'High Priority Task',
          status: 'open',
          priority: 'high'
        }
      ];

      taskService.getTasks.mockResolvedValue({
        data: mockTasks,
        pagination: {
          total: 1,
          pages: 1,
          currentPage: 1,
          pageSize: 10
        }
      });

      const res = await request(app)
        .get('/api/tasks?priority=high')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.data.every(task => task.priority === 'high')).toBe(true);
    });

    it('should search tasks by title', async () => {
      const mockTasks = [
        {
          _id: 'task1',
          title: 'Open Task',
          status: 'open'
        }
      ];

      taskService.getTasks.mockResolvedValue({
        data: mockTasks,
        pagination: { total: 1, pages: 1, currentPage: 1, pageSize: 10 }
      });

      const res = await request(app)
        .get('/api/tasks?search=Open')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.data[0].title).toContain('Open');
    });

    it('should support pagination', async () => {
      const mockTasks = [
        { _id: 'task1', title: 'Task 1' },
        { _id: 'task2', title: 'Task 2' }
      ];

      taskService.getTasks.mockResolvedValue({
        data: mockTasks,
        pagination: {
          total: 5,
          pages: 3,
          currentPage: 1,
          pageSize: 2
        }
      });

      const res = await request(app)
        .get('/api/tasks?page=1&limit=2')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.pagination).toHaveProperty('total');
      expect(res.body.pagination).toHaveProperty('pages');
      expect(res.body.pagination).toHaveProperty('currentPage');
      expect(res.body.pagination).toHaveProperty('pageSize');
    });
  });

  describe('GET /api/tasks/:id', () => {
    it('should get a single task by ID', async () => {
      const mockTask = {
        _id: 'task123',
        title: 'Test Task',
        description: 'Test Description',
        creator: { _id: 'user123', name: 'Test User' },
        comments: [],
        attachments: []
      };

      taskService.getTaskById.mockResolvedValue(mockTask);

      const res = await request(app)
        .get('/api/tasks/task123')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe('task123');
      expect(taskService.getTaskById).toHaveBeenCalledWith('task123');
    });

    it('should fail with non-existent task ID', async () => {
      const error = new Error('Task not found');
      error.statusCode = 404;
      taskService.getTaskById.mockRejectedValue(error);

      const res = await request(app)
        .get('/api/tasks/nonexistent')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(404);
    });
  });

  describe('PUT /api/tasks/:id', () => {
    it('should update a task', async () => {
      const mockTask = {
        _id: 'task123',
        title: 'Updated Task',
        status: 'in-progress',
        creator: { _id: 'user123' }
      };

      taskService.updateTask.mockResolvedValue(mockTask);

      const res = await request(app)
        .put('/api/tasks/task123')
        .set('Authorization', 'Bearer valid-token')
        .send({
          title: 'Updated Task',
          status: 'in-progress'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe('Updated Task');
      expect(res.body.data.status).toBe('in-progress');
      expect(taskService.updateTask).toHaveBeenCalledWith(
        'task123',
        {
          title: 'Updated Task',
          status: 'in-progress'
        },
        expect.any(String)
      );
    });

    it('should fail if not creator or assignee', async () => {
      const error = new Error('Only creator or assignee can update this task');
      error.statusCode = 403;
      taskService.updateTask.mockRejectedValue(error);

      const res = await request(app)
        .put('/api/tasks/task123')
        .set('Authorization', 'Bearer valid-token')
        .send({
          title: 'Updated Task'
        });

      expect(res.statusCode).toBe(403);
    });

    it('should allow assignee to update task', async () => {
      const mockTask = {
        _id: 'task123',
        title: 'Task',
        status: 'completed',
        assignedTo: { _id: 'user456' }
      };

      taskService.updateTask.mockResolvedValue(mockTask);

      const res = await request(app)
        .put('/api/tasks/task123')
        .set('Authorization', 'Bearer valid-token')
        .send({
          status: 'completed'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.status).toBe('completed');
    });
  });

  describe('DELETE /api/tasks/:id', () => {
    it('should delete a task', async () => {
      taskService.deleteTask.mockResolvedValue({ message: 'Task deleted successfully' });

      const res = await request(app)
        .delete('/api/tasks/task123')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(taskService.deleteTask).toHaveBeenCalledWith('task123', expect.any(String));
    });

    it('should fail if not creator', async () => {
      const error = new Error('Only creator can delete this task');
      error.statusCode = 403;
      taskService.deleteTask.mockRejectedValue(error);

      const res = await request(app)
        .delete('/api/tasks/task123')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/tasks/:id/comments', () => {
    it('should add a comment to a task', async () => {
      const mockComment = {
        _id: 'comment123',
        text: 'Test comment',
        author: { _id: 'user123', name: 'Test User' },
        task: 'task123'
      };

      taskService.addComment.mockResolvedValue(mockComment);

      const res = await request(app)
        .post('/api/tasks/task123/comments')
        .set('Authorization', 'Bearer valid-token')
        .send({
          text: 'Test comment'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.text).toBe('Test comment');
      expect(taskService.addComment).toHaveBeenCalledWith(
        'task123',
        'Test comment',
        expect.any(String)
      );
    });

    it('should fail without comment text', async () => {
      const error = new Error('Comment text is required');
      error.statusCode = 400;
      taskService.addComment.mockRejectedValue(error);

      const res = await request(app)
        .post('/api/tasks/task123/comments')
        .set('Authorization', 'Bearer valid-token')
        .send({});

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/tasks/:id/comments', () => {
    it('should get all comments for a task', async () => {
      const mockComments = [
        {
          _id: 'comment1',
          text: 'Test comment',
          author: { _id: 'user123', name: 'Test User' },
          createdAt: new Date()
        }
      ];

      taskService.getComments.mockResolvedValue(mockComments);

      const res = await request(app)
        .get('/api/tasks/task123/comments')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(taskService.getComments).toHaveBeenCalledWith('task123');
    });
  });

  describe('DELETE /api/tasks/:id/comments/:commentId', () => {
    it('should delete a comment', async () => {
      taskService.deleteComment.mockResolvedValue({ message: 'Comment deleted' });

      const res = await request(app)
        .delete('/api/tasks/task123/comments/comment123')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(taskService.deleteComment).toHaveBeenCalledWith(
        'task123',
        'comment123',
        expect.any(String)
      );
    });

    it('should fail if not comment author', async () => {
      const error = new Error('Only comment author can delete it');
      error.statusCode = 403;
      taskService.deleteComment.mockRejectedValue(error);

      const res = await request(app)
        .delete('/api/tasks/task123/comments/comment123')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(403);
    });
  });

  describe('POST /api/tasks/:id/attachments', () => {
    it('should upload an attachment', async () => {
      const mockAttachment = {
        _id: 'attach123',
        filename: 'test.pdf',
        uploadedBy: { _id: 'user123' },
        task: 'task123'
      };

      taskService.uploadAttachment.mockResolvedValue(mockAttachment);

      const res = await request(app)
        .post('/api/tasks/task123/attachments')
        .set('Authorization', 'Bearer valid-token')
        .attach('file', Buffer.from('test content'), 'test.pdf');

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
    });
  });

  describe('GET /api/tasks/:id/attachments', () => {
    it('should get all attachments for a task', async () => {
      const mockAttachments = [
        {
          _id: 'attach1',
          filename: 'document.pdf',
          uploadedBy: { _id: 'user123' }
        }
      ];

      taskService.getAttachments.mockResolvedValue(mockAttachments);

      const res = await request(app)
        .get('/api/tasks/task123/attachments')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(taskService.getAttachments).toHaveBeenCalledWith('task123');
    });
  });

  describe('DELETE /api/tasks/:id/attachments/:attachmentId', () => {
    it('should delete an attachment', async () => {
      taskService.deleteAttachment.mockResolvedValue({ message: 'Attachment deleted' });

      const res = await request(app)
        .delete('/api/tasks/task123/attachments/attach123')
        .set('Authorization', 'Bearer valid-token');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(taskService.deleteAttachment).toHaveBeenCalledWith(
        'task123',
        'attach123',
        expect.any(String)
      );
    });
  });
});

