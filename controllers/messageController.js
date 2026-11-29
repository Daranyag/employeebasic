const Message = require('../models/Message');
const User = require('../models/User');
const { successResponse, errorResponse } = require('../utils/apiResponse');

/**
 * @desc    Admin sends a message to an employee/user
 * @route   POST /api/messages/send
 * @access  Private / Admin
 */
const sendMessage = async (req, res, next) => {
  try {
    const { recipientEmail, subject, message } = req.body;

    if (!recipientEmail || !message) {
      return errorResponse(res, 400, 'Recipient email and message content are required');
    }

    const recipientUser = await User.findOne({ email: recipientEmail.toLowerCase() });
    if (!recipientUser) {
      return errorResponse(res, 404, 'No registered user found with that email address');
    }

    const newMessage = await Message.create({
      sender: req.user._id,
      senderName: req.user.name || 'System Administrator',
      recipient: recipientUser._id,
      recipientEmail: recipientUser.email,
      subject: subject || 'Notice from Administrator',
      message,
    });

    return successResponse(res, 201, 'Message delivered to user successfully', {
      message: newMessage,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    User gets their inbox messages
 * @route   GET /api/messages/inbox
 * @access  Private (User & Admin)
 */
const getMyMessages = async (req, res, next) => {
  try {
    const messages = await Message.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .populate('sender', 'name email role');

    return successResponse(res, 200, 'Messages retrieved', { messages });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin gets sent messages history
 * @route   GET /api/messages/sent
 * @access  Private / Admin
 */
const getSentMessages = async (req, res, next) => {
  try {
    const messages = await Message.find({ sender: req.user._id })
      .sort({ createdAt: -1 })
      .populate('recipient', 'name email');

    return successResponse(res, 200, 'Sent messages retrieved', { messages });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark message as read
 * @route   PATCH /api/messages/:id/read
 * @access  Private
 */
const markAsRead = async (req, res, next) => {
  try {
    const msg = await Message.findOne({ _id: req.params.id, recipient: req.user._id });
    if (!msg) {
      return errorResponse(res, 404, 'Message not found');
    }
    msg.isRead = true;
    await msg.save();
    return successResponse(res, 200, 'Message marked as read', { message: msg });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  sendMessage,
  getMyMessages,
  getSentMessages,
  markAsRead,
};
