-- MySQL Database Setup Script
-- Run this in MySQL Workbench or MySQL command line

-- Create database
CREATE DATABASE IF NOT EXISTS zenofinance CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user (if it doesn't exist)
CREATE USER IF NOT EXISTS 'zeno_user'@'localhost' IDENTIFIED BY 'StrongPassword123!';

-- Grant privileges
GRANT ALL PRIVILEGES ON zenofinance.* TO 'zeno_user'@'localhost';

-- Flush privileges
FLUSH PRIVILEGES;

-- Verify
SHOW DATABASES LIKE 'zenofinance';
SELECT User, Host FROM mysql.user WHERE User = 'zeno_user';

