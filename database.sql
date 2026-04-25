-- ================================================================
-- JustPlay – MySQL schema for WAMP / phpMyAdmin
-- ================================================================
-- Usage:
--   1) Open phpMyAdmin → create database justplay_db (utf8mb4_unicode_ci)
--   2) Import this file, or run: mysql -u root < database.sql
-- ================================================================

CREATE DATABASE IF NOT EXISTS `justplay_db`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `justplay_db`;

-- ======================== CORE TABLES ========================

CREATE TABLE IF NOT EXISTS `users` (
  `id`              INT AUTO_INCREMENT PRIMARY KEY,
  `username`        VARCHAR(100) NOT NULL UNIQUE,
  `email`           VARCHAR(100) NOT NULL UNIQUE,
  `password_hash`   VARCHAR(255) NOT NULL,
  `profile_picture` TEXT DEFAULT NULL,
  `role`            VARCHAR(30) NOT NULL DEFAULT 'player',
  `phone`           VARCHAR(30) DEFAULT NULL,
  `position`        VARCHAR(100) DEFAULT NULL,
  `job`             VARCHAR(100) DEFAULT NULL,
  `age`             INT DEFAULT 0,
  `skill_level`     VARCHAR(50) DEFAULT '',
  `bio`             TEXT DEFAULT NULL,
  `goals`           INT DEFAULT 0,
  `wins`            INT DEFAULT 0,
  `matches_played`  INT DEFAULT 0,
  `rating`          FLOAT DEFAULT 0,
  `created_at`      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `stadiums` (
  `id`                INT AUTO_INCREMENT PRIMARY KEY,
  `owner_id`          INT DEFAULT NULL,
  `name`              VARCHAR(150) NOT NULL,
  `city`              VARCHAR(100) DEFAULT '',
  `address`           VARCHAR(255) DEFAULT '',
  `latitude`          DECIMAL(10,8) DEFAULT NULL,
  `longitude`         DECIMAL(11,8) DEFAULT NULL,
  `price`             DECIMAL(10,2) DEFAULT 0,
  `rating`            FLOAT DEFAULT 0,
  `capacity`          INT DEFAULT 0,
  `surface`           VARCHAR(50) DEFAULT 'Grass',
  `image`             VARCHAR(500) DEFAULT '',
  `images`            JSON DEFAULT NULL,
  `amenities`         JSON DEFAULT NULL,
  `slots`             JSON DEFAULT NULL,
  `unavailable_slots` JSON DEFAULT NULL,
  `description`       TEXT DEFAULT NULL,
  `created_at`        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `matches` (
  `id`              INT AUTO_INCREMENT PRIMARY KEY,
  `title`           VARCHAR(150) NOT NULL,
  `stadium_id`      INT NOT NULL,
  `creator_id`      INT DEFAULT NULL,
  `date`            DATE NOT NULL,
  `time`            TIME NOT NULL,
  `max_players`     INT DEFAULT 10,
  `fee`             DECIMAL(10,2) DEFAULT 0,
  `skill_level`     ENUM('beginner','intermediate','pro') DEFAULT 'intermediate',
  `status`          ENUM('open','full','finished','cancelled') DEFAULT 'open',
  `type`            VARCHAR(10) DEFAULT 'public',
  `code`            VARCHAR(10) DEFAULT NULL,
  `rules`           JSON DEFAULT NULL,
  `description`     TEXT DEFAULT NULL,
  `created_at`      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`stadium_id`) REFERENCES `stadiums`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`creator_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `teams` (
  `id`         INT AUTO_INCREMENT PRIMARY KEY,
  `name`       VARCHAR(150) NOT NULL,
  `captain_id` INT DEFAULT NULL,
  `emoji`      VARCHAR(10) DEFAULT '🛡️',
  `color`      VARCHAR(20) DEFAULT '#0f2420',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`captain_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `match_players` (
  `id`          INT AUTO_INCREMENT PRIMARY KEY,
  `match_id`    INT NOT NULL,
  `user_id`     INT DEFAULT NULL,
  `team_id`     INT DEFAULT NULL,
  `player_name` VARCHAR(150) NOT NULL,
  `joined_at`   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`match_id`) REFERENCES `matches`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `bookings` (
  `id`           INT AUTO_INCREMENT PRIMARY KEY,
  `user_id`      INT DEFAULT NULL,
  `stadium_id`   INT NOT NULL,
  `booking_date` DATE NOT NULL,
  `slot_time`    TIME NOT NULL,
  `code`         VARCHAR(32) NOT NULL,
  `status`       ENUM('pending','confirmed','cancelled') DEFAULT 'pending',
  `created_at`   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`stadium_id`) REFERENCES `stadiums`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ======================== EXTRA TABLES ========================

CREATE TABLE IF NOT EXISTS `team_players` (
  `id`      INT AUTO_INCREMENT PRIMARY KEY,
  `team_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `team_members` (
  `id`          INT AUTO_INCREMENT PRIMARY KEY,
  `team_id`     INT NOT NULL,
  `player_name` VARCHAR(150) NOT NULL,
  FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `tournaments` (
  `id`          INT AUTO_INCREMENT PRIMARY KEY,
  `name`        VARCHAR(150) NOT NULL,
  `creator_id`  INT DEFAULT NULL,
  `stadium_id`  INT DEFAULT NULL,
  `start_date`  DATE DEFAULT NULL,
  `end_date`    DATE DEFAULT NULL,
  `max_teams`   INT DEFAULT 8,
  `prize`       VARCHAR(100) DEFAULT NULL,
  `entry_fee`   INT DEFAULT 0,
  `status`      VARCHAR(20) DEFAULT 'open',
  `description` TEXT DEFAULT NULL,
  `created_at`  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`creator_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`stadium_id`) REFERENCES `stadiums`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `tournament_entries` (
  `id`            INT AUTO_INCREMENT PRIMARY KEY,
  `tournament_id` INT NOT NULL,
  `team_id`       INT DEFAULT NULL,
  `player_id`     INT NOT NULL,
  `joined_at`     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`tournament_id`) REFERENCES `tournaments`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`player_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `tournament_teams` (
  `id`            INT AUTO_INCREMENT PRIMARY KEY,
  `tournament_id` INT NOT NULL,
  `team_id`       INT NOT NULL,
  FOREIGN KEY (`tournament_id`) REFERENCES `tournaments`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `tournament_matches` (
  `id`            INT AUTO_INCREMENT PRIMARY KEY,
  `tournament_id` INT NOT NULL,
  `team1_id`      INT NOT NULL,
  `team2_id`      INT NOT NULL,
  `date`          DATE DEFAULT NULL,
  `score_team1`   INT DEFAULT 0,
  `score_team2`   INT DEFAULT 0,
  `status`        ENUM('scheduled','playing','finished') DEFAULT 'scheduled',
  FOREIGN KEY (`tournament_id`) REFERENCES `tournaments`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`team1_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`team2_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `reviews` (
  `id`         INT AUTO_INCREMENT PRIMARY KEY,
  `user_id`    INT DEFAULT NULL,
  `stadium_id` INT DEFAULT NULL,
  `rating`     INT DEFAULT 0,
  `comment`    TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`stadium_id`) REFERENCES `stadiums`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ======================== NOTIFICATIONS TABLE ========================

CREATE TABLE IF NOT EXISTS `notifications` (
  `id`         INT AUTO_INCREMENT PRIMARY KEY,
  `user_id`    INT NOT NULL,
  `type`       VARCHAR(30) DEFAULT 'info',
  `icon`       VARCHAR(10) DEFAULT 'ℹ️',
  `title`      VARCHAR(200) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `is_read`    TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `match_chat` (
  `id`         INT AUTO_INCREMENT PRIMARY KEY,
  `match_id`   INT NOT NULL,
  `user_id`    INT DEFAULT NULL,
  `sender_name` VARCHAR(150) NOT NULL,
  `message`    TEXT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`match_id`) REFERENCES `matches`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ======================== SEED DATA: STADIUMS ========================

INSERT INTO `stadiums` (`name`, `city`, `address`, `latitude`, `longitude`, `price`, `rating`, `capacity`, `surface`, `image`, `images`, `amenities`, `slots`, `unavailable_slots`, `description`)
VALUES
('Stade du 5 Juillet 1962', 'Algiers', 'Algiers', 36.73720000, 3.05360000, 1500, 4.8, 80000, 'Grass',
 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop',
 '["https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop"]',
 '["💡 Floodlights","🅿️ Parking"]',
 '["08:00","10:00","14:00","16:00","18:00","20:00"]',
 '[]', 'Historic national stadium.'),

('Stade Omar Hamadi', 'Algiers', 'Algiers', 36.77500000, 3.05830000, 900, 4.4, 10000, 'Grass',
 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=600&h=400&fit=crop',
 '["https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=600&h=400&fit=crop"]',
 '["💡 Floodlights"]',
 '["09:00","11:00","13:00","15:00","17:00","19:00"]',
 '[]', 'Classic pitch by the sea.'),

('Stade Miloud Hadefi', 'Oran', 'Oran', 35.69870000, -0.63490000, 1200, 4.7, 20000, 'Grass',
 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop',
 '["https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop"]',
 '["💡 Floodlights","🅿️ Parking"]',
 '["08:00","10:00","12:00","14:00","16:00","18:00"]',
 '[]', 'Modern stadium in the heart of Oran.'),

('Stade 20 Août 1955', 'Bordj Bou Arreridj', 'Route de Sétif, 100 Boulevard Houari Boumédiène, Bordj Bou Arreridj', 36.06670000, 4.76670000, 800, 4.8, 10000, 'Grass',
 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop',
 '["https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop","https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop","https://images.unsplash.com/photo-1551958219-acbc608c6377?w=600&h=400&fit=crop"]',
 '["💡 Floodlights","🚿 Showers","🅿️ Parking","🏪 Snack Bar","👕 Changing Rooms","📹 CCTV"]',
 '["08:00","10:00","14:00","16:00","18:00","20:00","22:00"]',
 '["10:00","18:00"]', 'Historic stadium in the heart of BBA. Natural grass and great atmosphere.'),

('Complexe Sportif El Mokrani', 'Bordj Bou Arreridj', 'El Mokrani Sports Complex, Bordj Bou Arreridj', 36.07320000, 4.76110000, 800, 4.5, 5000, 'Turf',
 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop',
 '["https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop","https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=600&h=400&fit=crop","https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=600&h=400&fit=crop"]',
 '["💡 Floodlights","🅿️ Parking","🏪 Canteen","📶 Free WiFi"]',
 '["09:00","11:00","13:00","15:00","17:00","19:00","21:00"]',
 '["13:00"]', 'Modern artificial turf field near the university.'),

('Stade Bouzidi (Stade Bouzidi Messaoud)', 'Bordj Bou Arreridj', 'Tribunal administratif, El Anasser, Bordj Bou Arreridj', 36.06953000, 4.76017000, 900, 4.9, 8000, 'Grass',
 'https://images.unsplash.com/photo-1551958219-acbc608c6377?w=600&h=400&fit=crop',
 '["https://images.unsplash.com/photo-1551958219-acbc608c6377?w=600&h=400&fit=crop","https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop","https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop"]',
 '["💡 Floodlights","🚿 Showers","🅿️ Parking","🏪 Restaurant","👕 Lockers","📹 CCTV","🎵 Sound System","📶 Free WiFi"]',
 '["08:00","10:00","12:00","14:00","16:00","18:00","20:00"]',
 '["08:00","14:00"]', 'Top-tier facility with professional amenities.'),

('Arena 5 Juillet (Sports Hall 5 Juillet)', 'Bordj Bou Arreridj', 'Centre Ville, Bordj Bou Arreridj', 36.07320000, 4.76110000, 900, 4.6, 3000, 'Turf',
 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=600&h=400&fit=crop',
 '["https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=600&h=400&fit=crop","https://images.unsplash.com/photo-1551958219-acbc608c6377?w=600&h=400&fit=crop","https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop"]',
 '["💡 Floodlights","🚿 Showers","🅿️ Parking","👕 Changing Rooms"]',
 '["10:00","12:00","14:00","16:00","18:00","20:00"]',
 '["16:00","20:00"]', 'Popular spot for evening matches.'),

('Salle Omnisports BBA (Multi-purpose Sports Hall)', 'Bordj Bou Arreridj', 'Salle Omnisports, Bordj Bou Arreridj', 36.07501000, 4.76136000, 800, 4.9, 2000, 'Indoor',
 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=600&h=400&fit=crop',
 '["https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=600&h=400&fit=crop","https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop","https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=600&h=400&fit=crop"]',
 '["❄️ Air Conditioned","🚿 Showers","🅿️ Parking","🏪 Café","👕 Lockers","📹 CCTV","📶 Free WiFi","🎵 Music"]',
 '["08:00","10:00","12:00","14:00","16:00","18:00","20:00","22:00"]',
 '["12:00"]', 'Premium indoor facility. Play futsal in comfort.'),

('Terrain El Anasser (El Anasser Ground)', 'Bordj Bou Arreridj', 'El Anasser, Bordj Bou Arreridj', 36.03970000, 4.81830000, 700, 4.3, 1000, 'Grass',
 'https://images.unsplash.com/photo-1553778263-73a83bab9b0c?w=600&h=400&fit=crop',
 '["https://images.unsplash.com/photo-1553778263-73a83bab9b0c?w=600&h=400&fit=crop","https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop","https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop"]',
 '["💡 Floodlights","🅿️ Parking","🏖️ Beach View"]',
 '["09:00","11:00","15:00","17:00","19:00"]',
 '[]', 'Affordable pitch with a great view of the mountains.');