const express = require('express');
const router = express.Router();
const taskController = require('../controllers/task.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const upload = require('../services/upload.service');

// All routes are protected
router.use(authMiddleware);

// Task CRUD operations
router.post('/', taskController.createTask);
router.get('/', taskController.getTasks);
router.get('/:id', taskController.getTaskById);
router.put('/:id', taskController.updateTask);
router.delete('/:id', taskController.deleteTask);

// Comment operations
router.post('/:id/comments', taskController.addComment);
router.get('/:id/comments', taskController.getComments);
router.delete('/:id/comments/:commentId', taskController.deleteComment);

// Attachment operations
router.post('/:id/attachments', upload.single('file'), taskController.uploadAttachment);
router.get('/:id/attachments', taskController.getAttachments);
router.delete('/:id/attachments/:attachmentId', taskController.deleteAttachment);

module.exports = router;
