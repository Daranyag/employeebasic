const jwt = require('jsonwebtoken');

/**
 * Generate a signed JSON Web Token
 * @param {string} id - User ObjectId
 * @param {string} role - User Role ('Admin' | 'User')
 * @returns {string} Signed JWT
 */
const generateToken = (id, role) => {
  return jwt.sign(
    { id, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

module.exports = generateToken;
