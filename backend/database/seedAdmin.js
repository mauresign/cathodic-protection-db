const bcrypt = require('bcrypt');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

async function createAdminUser() {
  try {
    // Generate password hash untuk 'admin123'
    const hashedPassword = await bcrypt.hash('admin123', 10);

    // Cek apakah admin sudah ada
    const checkAdmin = await pool.query(
      'SELECT * FROM users WHERE username = $1',
      ['admin']
    );

    if (checkAdmin.rows.length > 0) {
      console.log('Admin user sudah ada!');
      return;
    }

    // Insert admin user
    const result = await pool.query(
      'INSERT INTO users (username, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, username, email, role',
      ['admin', 'admin@cathodic.com', hashedPassword, 'admin']
    );

    console.log('Admin user berhasil dibuat:');
    console.log(result.rows[0]);
    console.log('\nCredentials:');
    console.log('Username: admin');
    console.log('Password: admin123');
  } catch (error) {
    console.error('Error creating admin user:', error);
  } finally {
    await pool.end();
  }
}

createAdminUser();
