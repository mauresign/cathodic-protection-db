const bcrypt = require('bcrypt');
const pool = require('../config/database');

// Get all users (admin only)
const getAllUsers = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, username, email, role, created_at, updated_at FROM users ORDER BY created_at DESC'
    );

    res.json({
      success: true,
      users: result.rows
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get user by ID (admin only)
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'SELECT id, username, email, role, created_at, updated_at FROM users WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      success: true,
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create new user (admin only)
const createUser = async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    // Validation
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email, and password are required' });
    }

    // Check if username already exists
    const checkUsername = await pool.query(
      'SELECT * FROM users WHERE username = $1',
      [username]
    );

    if (checkUsername.rows.length > 0) {
      return res.status(400).json({ message: 'Username already exists' });
    }

    // Check if email already exists
    const checkEmail = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (checkEmail.rows.length > 0) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert new user
    const result = await pool.query(
      'INSERT INTO users (username, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, username, email, role, created_at',
      [username, email, hashedPassword, role || 'user']
    );

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update user (admin only)
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { username, email, password, role } = req.body;

    // Check if user exists
    const checkUser = await pool.query(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );

    if (checkUser.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if new username already exists (if changed)
    if (username && username !== checkUser.rows[0].username) {
      const checkUsername = await pool.query(
        'SELECT * FROM users WHERE username = $1 AND id != $2',
        [username, id]
      );

      if (checkUsername.rows.length > 0) {
        return res.status(400).json({ message: 'Username already exists' });
      }
    }

    // Check if new email already exists (if changed)
    if (email && email !== checkUser.rows[0].email) {
      const checkEmail = await pool.query(
        'SELECT * FROM users WHERE email = $1 AND id != $2',
        [email, id]
      );

      if (checkEmail.rows.length > 0) {
        return res.status(400).json({ message: 'Email already exists' });
      }
    }

    // Build update query
    let updateQuery = 'UPDATE users SET updated_at = CURRENT_TIMESTAMP';
    const queryParams = [];
    let paramCount = 1;

    if (username) {
      updateQuery += `, username = $${paramCount}`;
      queryParams.push(username);
      paramCount++;
    }

    if (email) {
      updateQuery += `, email = $${paramCount}`;
      queryParams.push(email);
      paramCount++;
    }

    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updateQuery += `, password = $${paramCount}`;
      queryParams.push(hashedPassword);
      paramCount++;
    }

    if (role) {
      updateQuery += `, role = $${paramCount}`;
      queryParams.push(role);
      paramCount++;
    }

    updateQuery += ` WHERE id = $${paramCount} RETURNING id, username, email, role, updated_at`;
    queryParams.push(id);

    const result = await pool.query(updateQuery, queryParams);

    res.json({
      success: true,
      message: 'User updated successfully',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete user (admin only)
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user exists
    const checkUser = await pool.query(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );

    if (checkUser.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent deleting yourself
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ message: 'You cannot delete your own account' });
    }

    // Delete user
    await pool.query('DELETE FROM users WHERE id = $1', [id]);

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
};
