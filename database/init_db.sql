CREATE DATABASE IF NOT EXISTS smart_interviewer;
USE smart_interviewer;

-- Users table is created automatically by Hibernate, but here is the reference:
/*
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255),
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50),
    created_at TIMESTAMP
);
*/
