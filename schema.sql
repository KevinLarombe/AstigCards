-- ==========================================
-- ASTIGCARDS DATABASE SETUP SCHEMA
-- Import this file directly into phpMyAdmin
-- ==========================================

-- 1. Create the Database Schema
CREATE DATABASE IF NOT EXISTS `astigcards_db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `astigcards_db`;

-- 2. Create the Flashcards Table Structure
CREATE TABLE IF NOT EXISTS `flashcards` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `front` TEXT NOT NULL,
  `back` TEXT NOT NULL,
  `category` VARCHAR(255) NOT NULL,
  `difficulty` VARCHAR(50) NOT NULL,
  `created_at` VARCHAR(100) NOT NULL,
  `updated_at` VARCHAR(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Seed Beautiful Initial Cards
INSERT INTO `flashcards` (`front`, `back`, `category`, `difficulty`, `created_at`, `updated_at`) VALUES
('How many players are on the field for one team in a standard soccer match?', '11 players. This includes 10 outfield players and 1 goalkeeper.', 'Sports', 'Easy', '2026-06-03T10:00:00.000Z', '2026-06-03T10:00:00.000Z'),
('What planet in our solar system is known as the Red Planet?', 'Mars. It is called the Red Planet because of the iron oxide (rust) on its surface.', 'Science', 'Easy', '2026-06-03T10:01:00.000Z', '2026-06-03T10:01:00.000Z'),
('What is the square root of 81?', '9. (9 multiplied by 9 equals 81).', 'Math', 'Easy', '2026-06-03T10:02:00.000Z', '2026-06-03T10:02:00.000Z'),
('What is a word called that has the opposite meaning of another word?', 'An antonym. For example, \'hot\' is the antonym of \'cold\'.', 'English', 'Easy', '2026-06-03T10:03:00.000Z', '2026-06-03T10:03:00.000Z');
