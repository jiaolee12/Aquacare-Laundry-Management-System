-- ============================================================================
-- AquaCare Laundry Management System - MySQL / MariaDB Schema for XAMPP
-- Import this file via phpMyAdmin (http://localhost/phpmyadmin)
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `aquacare_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `aquacare_db`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(64) NOT NULL,
  `display_name` VARCHAR(100) NOT NULL,
  `role` ENUM('Admin', 'Staff') NOT NULL DEFAULT 'Staff',
  `password_hash` VARCHAR(255) NOT NULL,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `token_version` INT NOT NULL DEFAULT 1,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `customers` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(150) NOT NULL,
  `contact` VARCHAR(64) NOT NULL,
  `address` TEXT NOT NULL,
  `notes` TEXT NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_customers_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `customer_id` INT NULL,
  `customer_name` VARCHAR(150) NOT NULL,
  `contact` VARCHAR(64) NOT NULL,
  `service_id` VARCHAR(32) NOT NULL,
  `temperature` VARCHAR(16) NOT NULL,
  `weight_kg` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `item_count` INT NOT NULL DEFAULT 0,
  `notes` TEXT NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  `pickup_time` VARCHAR(40) NULL,
  `paid_at` VARCHAR(40) NULL,
  `total` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `amount_paid` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `state` VARCHAR(32) NOT NULL,
  `processing_step` VARCHAR(32) NOT NULL,
  `manual_hold` TINYINT(1) NOT NULL DEFAULT 0,
  `stage_index` INT NOT NULL DEFAULT 0,
  `machine_name` VARCHAR(64) NULL,
  `paid` TINYINT(1) NOT NULL DEFAULT 0,
  `pay_method` VARCHAR(32) NULL,
  `fulfillment` VARCHAR(32) NOT NULL,
  `address` TEXT NOT NULL,
  `rider` VARCHAR(100) NOT NULL,
  `delivery_time` VARCHAR(64) NOT NULL,
  `dispatch_status` VARCHAR(32) NOT NULL DEFAULT 'NONE',
  `bag_count` INT NOT NULL DEFAULT 1,
  `bag_tags_json` TEXT NOT NULL,
  `add_ons_json` TEXT NOT NULL,
  `add_ons_total` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  KEY `idx_orders_customer` (`customer_id`),
  KEY `idx_orders_state` (`state`),
  CONSTRAINT `fk_orders_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `order_payments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `order_id` INT NOT NULL,
  `payment_seq` INT NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `method` VARCHAR(32) NOT NULL,
  `paid_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_payments_order` (`order_id`),
  CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `inventory` (
  `id` VARCHAR(32) NOT NULL,
  `stock` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `max_capacity` DECIMAL(10,2) NOT NULL DEFAULT 100.00,
  `low_threshold` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `unit_type` VARCHAR(16) NOT NULL,
  `total_used` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `last_restocked` VARCHAR(40) NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `expenses` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `category` VARCHAR(32) NOT NULL,
  `description` VARCHAR(255) NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `expense_date` VARCHAR(16) NOT NULL,
  `notes` TEXT NOT NULL,
  `recorded_by` VARCHAR(100) NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_expenses_date` (`expense_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notifications` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `order_id` INT NOT NULL,
  `order_no` VARCHAR(40) NOT NULL,
  `customer_name` VARCHAR(150) NOT NULL,
  `contact` VARCHAR(64) NOT NULL,
  `type` VARCHAR(32) NOT NULL,
  `channel` VARCHAR(32) NOT NULL,
  `status` VARCHAR(32) NOT NULL,
  `provider` VARCHAR(32) NOT NULL DEFAULT 'none',
  `provider_message_id` VARCHAR(128) NULL,
  `error_reason` TEXT NULL,
  `message` TEXT NOT NULL,
  `sent_by` VARCHAR(100) NOT NULL,
  `sent_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_notifications_order` (`order_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `shop_state_meta` (
  `meta_key` VARCHAR(64) NOT NULL,
  `meta_value` LONGTEXT NOT NULL,
  PRIMARY KEY (`meta_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `shop_backups` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `backup_name` VARCHAR(120) NOT NULL,
  `kind` VARCHAR(24) NOT NULL DEFAULT 'auto',
  `orders_count` INT NOT NULL DEFAULT 0,
  `customers_count` INT NOT NULL DEFAULT 0,
  `expenses_count` INT NOT NULL DEFAULT 0,
  `size_bytes` INT NOT NULL DEFAULT 0,
  `payload_json` LONGTEXT NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_backup_name` (`backup_name`),
  KEY `idx_backups_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `inventory` (`id`, `stock`, `max_capacity`, `low_threshold`, `unit_type`, `total_used`, `last_restocked`) VALUES
  ('DETERGENT', 2500.00, 5000.00, 500.00, 'ml', 0.00, NULL),
  ('SOFTENER', 2000.00, 4000.00, 400.00, 'ml', 0.00, NULL),
  ('BAGS', 40.00, 100.00, 12.00, 'pcs', 0.00, NULL);

INSERT IGNORE INTO `shop_state_meta` (`meta_key`, `meta_value`) VALUES
  ('clock_minutes', '480'),
  ('next_id', '1'),
  ('next_customer_id', '1'),
  ('next_expense_id', '1'),
  ('paused', '0'),
  ('speed_idx', '1'),
  ('machines_json', '[]'),
  ('queues_json', '{"WASH":[],"DRY":[],"IRON":[]}');

SET FOREIGN_KEY_CHECKS = 1;
