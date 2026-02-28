const taskService = require('../services/task.service');

/**
 * Create a new task with optional AI-generated description
 */
const createTask = async (req, res) => {
  try {
    const task = await taskService.createTask(req.body, req.user.id);

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: task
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
 * Get all tasks with filtering, sorting, and searching
 */
const getTasks = async (req, res) => {
  try {
    const { data, pagination } = await taskService.getTasks(req.query, req.user.id);

    res.status(200).json({
      success: true,
      data,
      pagination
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
 * Get a single task by ID
 */
const getTaskById = async (req, res) => {
  try {
    const task = await taskService.getTaskById(req.params.id);

    res.status(200).json({
      success: true,
      data: task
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
 * Update a task with email notifications for status changes
 */
const updateTask = async (req, res) => {
  try {
    const task = await taskService.updateTask(req.params.id, req.body, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      data: task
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
 * Delete a task
 */
const deleteTask = async (req, res) => {
  try {
    await taskService.deleteTask(req.params.id, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully'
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
 * Add a comment to a task
 */
const addComment = async (req, res) => {
  try {
    const comment = await taskService.addComment(req.params.id, req.body.text, req.user.id);

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: comment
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
 * Get comments for a task
 */
const getComments = async (req, res) => {
  try {
    const comments = await taskService.getComments(req.params.id);

    res.status(200).json({
      success: true,
      data: comments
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
 * Delete a comment
 */
const deleteComment = async (req, res) => {
  try {
    await taskService.deleteComment(req.params.id, req.params.commentId, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Comment deleted successfully'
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
 * Upload attachment to a task
 */
const uploadAttachment = async (req, res) => {
  try {
    const attachment = await taskService.uploadAttachment(req.params.id, req.file, req.user.id);

    res.status(201).json({
      success: true,
      message: 'Attachment uploaded successfully',
      data: attachment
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
 * Get all attachments for a task
 */
const getAttachments = async (req, res) => {
  try {
    const attachments = await taskService.getAttachments(req.params.id);

    res.status(200).json({
      success: true,
      data: attachments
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
 * Delete an attachment
 */
const deleteAttachment = async (req, res) => {
  try {
    await taskService.deleteAttachment(req.params.id, req.params.attachmentId, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Attachment deleted successfully'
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
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  addComment,
  getComments,
  deleteComment,
  uploadAttachment,
  getAttachments,
  deleteAttachment
};
