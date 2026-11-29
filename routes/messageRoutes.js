const express = require('express');
const router = express.Router();
const {
  sendMessage,
  getMyMessages,
  getSentMessages,
  markAsRead,
} = require('../controllers/messageController');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');

router.use(authenticate);

// Get my inbox messages (User or Admin)
router.get('/inbox', getMyMessages);

// Mark as read
router.patch('/:id/read', markAsRead);

// Admin send message to user
router.post('/send', authorize('Admin'), sendMessage);

// Admin list sent messages
router.get('/sent', authorize('Admin'), getSentMessages);

module.exports = router;
