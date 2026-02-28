const Task = require('../models/task.model');
const Comment = require('../models/comment.model');
const Attachment = require('../models/attachment.model');
const User = require('../models/user.model');
const fs = require('fs');
const { sendTaskAssignmentEmail, sendStatusUpdateEmail, sendCommentNotificationEmail } = require('./email.service');
const { generateTaskDescription } = require('./ai.service');

/**
 * Create a new task with optional AI-generated description
 * @param {Object} taskData - { title, description, dueDate, priority, assignedTo, team, generateDescription }
 * @param {string} userId - Creator user ID
 * @returns {Promise<Object>} - Created task object
 */
const createTask = async (taskData, userId) => {
  const { title, description, dueDate, priority, assignedTo, team, generateDescription } = taskData;

  // Validate required fields
  if (!title || title.trim() === '') {
    const error = new Error('Title is required');
    error.statusCode = 400;
    throw error;
  }

  let finalDescription = description || '';

  // Generate description using AI if requested
  if (generateDescription && !finalDescription) {
    finalDescription = await generateTaskDescription(title) || '';
  }

  const task = await Task.create({
    title,
    description: finalDescription,
    dueDate: dueDate || null,
    priority: priority || 'medium',
    creator: userId,
    assignedTo: assignedTo || null,
    team: team || null
  });

  const populatedTask = await task.populate([
    { path: 'creator', select: 'name email' },
    { path: 'assignedTo', select: 'name email' },
    { path: 'team', select: 'name' }
  ]);

  // Send email notification if task is assigned
  if (assignedTo) {
    const assignedUser = await User.findById(assignedTo);
    const creatorUser = await User.findById(userId);
    if (assignedUser) {
      sendTaskAssignmentEmail(assignedUser.email, title, creatorUser.name, task._id).catch(err => {
        console.error('Failed to send assignment email:', err.message);
      });
    }
  }

  return populatedTask;
};

/**
 * Get all tasks with filtering, sorting, and searching
 * @param {Object} filters - { status, priority, assignedTo, team, search, sortBy, page, limit }
 * @param {string} userId - Current user ID
 * @returns {Promise<Object>} - { tasks, pagination }
 */
const getTasks = async (filters, userId) => {
  const { status, priority, assignedTo, team, search, sortBy, page = 1, limit = 10 } = filters;

  let filter = {};

  // Status filter
  if (status) {
    filter.status = status;
  }

  // Priority filter
  if (priority) {
    filter.priority = priority;
  }

  // Assigned to filter
  if (assignedTo) {
    filter.assignedTo = assignedTo;
  }

  // Team filter
  if (team) {
    filter.team = team;
  }

  // Search in title and description
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  // Only get tasks assigned to or created by the current user
  filter.$or = filter.$or ? [...filter.$or, { creator: userId }, { assignedTo: userId }] : [{ creator: userId }, { assignedTo: userId }];

  // Sorting
  let sortOptions = {};
  if (sortBy) {
    const sortFields = sortBy.split(',');
    sortFields.forEach(field => {
      if (field.startsWith('-')) {
        sortOptions[field.substring(1)] = -1;
      } else {
        sortOptions[field] = 1;
      }
    });
  } else {
    sortOptions = { createdAt: -1 };
  }

  // Pagination
  const pageNum = parseInt(page, 10);
  const pageSize = parseInt(limit, 10);
  const skip = (pageNum - 1) * pageSize;

  const tasks = await Task.find(filter)
    .populate('creator', 'name email')
    .populate('assignedTo', 'name email')
    .populate('team', 'name')
    .sort(sortOptions)
    .skip(skip)
    .limit(pageSize);

  const total = await Task.countDocuments(filter);

  return {
    tasks,
    pagination: {
      total,
      pages: Math.ceil(total / pageSize),
      currentPage: pageNum,
      pageSize
    }
  };
};

/**
 * Get a single task by ID
 * @param {string} taskId - Task ID
 * @returns {Promise<Object>} - Task object
 */
const getTaskById = async (taskId) => {
  const task = await Task.findById(taskId)
    .populate('creator', 'name email')
    .populate('assignedTo', 'name email')
    .populate('team', 'name')
    .populate({
      path: 'comments',
      populate: { path: 'author', select: 'name email' }
    })
    .populate({
      path: 'attachments',
      populate: { path: 'uploadedBy', select: 'name email' }
    });

  if (!task) {
    const error = new Error('Task not found');
    error.statusCode = 404;
    throw error;
  }

  return task;
};

/**
 * Update a task with email notifications for status changes
 * @param {string} taskId - Task ID
 * @param {Object} updates - { title, description, dueDate, priority, status, assignedTo }
 * @param {string} userId - Current user ID
 * @returns {Promise<Object>} - Updated task object
 */
const updateTask = async (taskId, updates, userId) => {
  const { title, description, dueDate, priority, status, assignedTo } = updates;

  let task = await Task.findById(taskId);

  if (!task) {
    const error = new Error('Task not found');
    error.statusCode = 404;
    throw error;
  }

  // Check if user is creator or assigned to
  if (task.creator.toString() !== userId && task.assignedTo?.toString() !== userId) {
    const error = new Error('Not authorized to update this task');
    error.statusCode = 403;
    throw error;
  }

  const oldStatus = task.status;
  const oldAssignee = task.assignedTo;

  // Update fields
  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (dueDate !== undefined) task.dueDate = dueDate;
  if (priority !== undefined) task.priority = priority;
  if (status !== undefined) task.status = status;
  if (assignedTo !== undefined) task.assignedTo = assignedTo;

  await task.save();

  const updatedTask = await task.populate([
    { path: 'creator', select: 'name email' },
    { path: 'assignedTo', select: 'name email' },
    { path: 'team', select: 'name' }
  ]);

  // Send notifications
  const updatorUser = await User.findById(userId);

  // Notify about status change
  if (status !== undefined && status !== oldStatus) {
    const notifyUser = task.assignedTo || task.creator;
    if (notifyUser && notifyUser._id.toString() !== userId) {
      sendStatusUpdateEmail(notifyUser.email, task.title, status, updatorUser.name, taskId).catch(err => {
        console.error('Failed to send status update email:', err.message);
      });
    }
  }

  // Notify about reassignment
  if (assignedTo !== undefined && oldAssignee?.toString() !== assignedTo) {
    const newAssignee = await User.findById(assignedTo);
    if (newAssignee) {
      sendTaskAssignmentEmail(newAssignee.email, task.title, updatorUser.name, taskId).catch(err => {
        console.error('Failed to send assignment email:', err.message);
      });
    }
  }

  return updatedTask;
};

/**
 * Delete a task and associated comments/attachments
 * @param {string} taskId - Task ID
 * @param {string} userId - Current user ID
 * @returns {Promise<void>}
 */
const deleteTask = async (taskId, userId) => {
  const task = await Task.findById(taskId);

  if (!task) {
    const error = new Error('Task not found');
    error.statusCode = 404;
    throw error;
  }

  // Check if user is creator
  if (task.creator.toString() !== userId) {
    const error = new Error('Not authorized to delete this task');
    error.statusCode = 403;
    throw error;
  }

  // Delete associated comments and attachments
  await Comment.deleteMany({ task: taskId });
  await Attachment.deleteMany({ task: taskId });

  await Task.findByIdAndDelete(taskId);
};

/**
 * Add a comment to a task
 * @param {string} taskId - Task ID
 * @param {string} text - Comment text
 * @param {string} userId - Author user ID
 * @returns {Promise<Object>} - Created comment object
 */
const addComment = async (taskId, text, userId) => {
  if (!text || text.trim() === '') {
    const error = new Error('Comment text is required');
    error.statusCode = 400;
    throw error;
  }

  const task = await Task.findById(taskId);

  if (!task) {
    const error = new Error('Task not found');
    error.statusCode = 404;
    throw error;
  }

  const comment = await Comment.create({
    text,
    author: userId,
    task: taskId
  });

  task.comments.push(comment._id);
  await task.save();

  const populatedComment = await comment.populate('author', 'name email');

  return populatedComment;
};

/**
 * Get comments for a task
 * @param {string} taskId - Task ID
 * @returns {Promise<Array>} - Array of comments
 */
const getComments = async (taskId) => {
  const comments = await Comment.find({ task: taskId })
    .populate('author', 'name email')
    .sort({ createdAt: -1 });

  return comments;
};

/**
 * Delete a comment
 * @param {string} taskId - Task ID
 * @param {string} commentId - Comment ID
 * @param {string} userId - Current user ID
 * @returns {Promise<void>}
 */
const deleteComment = async (taskId, commentId, userId) => {
  const comment = await Comment.findById(commentId);

  if (!comment) {
    const error = new Error('Comment not found');
    error.statusCode = 404;
    throw error;
  }

  // Check if user is comment author
  if (comment.author.toString() !== userId) {
    const error = new Error('Not authorized to delete this comment');
    error.statusCode = 403;
    throw error;
  }

  await Comment.findByIdAndDelete(commentId);

  // Remove comment from task
  await Task.findByIdAndUpdate(taskId, { $pull: { comments: commentId } });
};

/**
 * Upload attachment to a task
 * @param {string} taskId - Task ID
 * @param {Object} file - File object from multer { originalname, path, mimetype, size }
 * @param {string} userId - Current user ID
 * @returns {Promise<Object>} - Created attachment object
 */
const uploadAttachment = async (taskId, file, userId) => {
  if (!file) {
    const error = new Error('No file provided');
    error.statusCode = 400;
    throw error;
  }

  const task = await Task.findById(taskId);

  if (!task) {
    const error = new Error('Task not found');
    error.statusCode = 404;
    throw error;
  }

  // Check if user is creator or assigned to
  if (task.creator.toString() !== userId && task.assignedTo?.toString() !== userId) {
    const error = new Error('Not authorized to upload attachment to this task');
    error.statusCode = 403;
    throw error;
  }

  const attachment = await Attachment.create({
    filename: file.originalname,
    filepath: file.path,
    mimetype: file.mimetype,
    size: file.size,
    uploadedBy: userId,
    task: taskId
  });

  task.attachments.push(attachment._id);
  await task.save();

  const populatedAttachment = await attachment.populate('uploadedBy', 'name email');

  return populatedAttachment;
};

/**
 * Get all attachments for a task
 * @param {string} taskId - Task ID
 * @returns {Promise<Array>} - Array of attachments
 */
const getAttachments = async (taskId) => {
  const attachments = await Attachment.find({ task: taskId })
    .populate('uploadedBy', 'name email')
    .sort({ createdAt: -1 });

  return attachments;
};

/**
 * Delete an attachment
 * @param {string} taskId - Task ID
 * @param {string} attachmentId - Attachment ID
 * @param {string} userId - Current user ID
 * @returns {Promise<void>}
 */
const deleteAttachment = async (taskId, attachmentId, userId) => {
  const attachment = await Attachment.findById(attachmentId);

  if (!attachment) {
    const error = new Error('Attachment not found');
    error.statusCode = 404;
    throw error;
  }

  // Check if user is uploader
  if (attachment.uploadedBy.toString() !== userId) {
    const error = new Error('Not authorized to delete this attachment');
    error.statusCode = 403;
    throw error;
  }

  // Delete file from disk
  try {
    fs.unlinkSync(attachment.filepath);
  } catch (fileErr) {
    console.warn('File already deleted or not found:', attachment.filepath);
  }

  await Attachment.findByIdAndDelete(attachmentId);

  // Remove from task
  await Task.findByIdAndUpdate(taskId, { $pull: { attachments: attachmentId } });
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
