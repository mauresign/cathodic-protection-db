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

async function updateAdminPassword() {
  try {
    // Generate password hash untuk 'admin123'
    const hashedPassword = await bcrypt.hash('admin123', 10);

    // Update admin user password
    const result = await pool.query(
      'UPDATE users SET password = $1 WHERE username = $2 RETURNING id, username, email, role',
      [hashedPassword, 'admin']
    );

    if (result.rows.length > 0) {
      console.log('✅ Admin password berhasil diupdate!');
      console.log(result.rows[0]);
      console.log('\n✅ Credentials:');
      console.log('Username: admin');
      console.log('Password: admin123');
    } else {
      console.log('❌ Admin user tidak ditemukan!');
    }
  } catch (error) {
    console.error('❌ Error updating admin password:', error);
  } finally {
    await pool.end();
  }
}

updateAdminPassword();
