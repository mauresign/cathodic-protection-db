-- Database: cathodic_protection
-- Table: users

-- Drop table if exists
DROP TABLE IF EXISTS users;

-- Create users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('admin', 'user')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on username and email for faster queries
CREATE INDEX idx_username ON users(username);
CREATE INDEX idx_email ON users(email);

-- Insert default admin user (password: admin123)
-- Password hash for 'admin123' using bcrypt
INSERT INTO users (username, email, password, role)
VALUES (
    'admin',
    'admin@cathodic.com',
    '$2b$10$rQZ9Z9Z9Z9Z9Z9Z9Z9Z9Z.eKX8vX8vX8vX8vX8vX8vX8vX8vX8vX8',
    'admin'
);

-- Note: Anda perlu generate password hash yang benar menggunakan bcrypt
-- Contoh code untuk generate hash:
-- const bcrypt = require('bcrypt');
-- const hash = await bcrypt.hash('admin123', 10);
-- console.log(hash);
