CREATE DATABASE IF NOT EXISTS madar_tech
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

USE madar_tech;

CREATE TABLE IF NOT EXISTS site_settings (
  id TINYINT UNSIGNED PRIMARY KEY CHECK (id = 1),
  brand JSON NOT NULL,
  tagline JSON NOT NULL,
  colors JSON NOT NULL,
  hero JSON NOT NULL,
  contact JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS site_sections (
  id VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  section_type ENUM('about', 'cards', 'programs', 'features', 'text', 'contact') NOT NULL,
  nav JSON NOT NULL,
  title JSON NOT NULL,
  body JSON NOT NULL,
  published BOOLEAN NOT NULL DEFAULT FALSE CHECK (published IN (0, 1)),
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS section_items (
  section_id VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  id VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  title JSON NOT NULL,
  body JSON NOT NULL,
  published BOOLEAN NOT NULL DEFAULT FALSE CHECK (published IN (0, 1)),
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (section_id, id),
  CONSTRAINT fk_section_items_section FOREIGN KEY (section_id)
    REFERENCES site_sections (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS users (
  username VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  password_hash VARCHAR(255) CHARACTER SET ascii NOT NULL,
  role ENUM('admin', 'editor') NOT NULL
) ENGINE = InnoDB;
