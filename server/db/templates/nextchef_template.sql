-- Next Chef Restaurant Order Management System & POS Database Template
-- Multi-Tenant Schema for Isolated MySQL Databases

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. Tables Info
CREATE TABLE IF NOT EXISTS `tables_info` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `table_number` VARCHAR(20) NOT NULL,
  `capacity` INT DEFAULT 4,
  `status` ENUM('Available', 'Occupied') DEFAULT 'Available'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Waiters
CREATE TABLE IF NOT EXISTS `waiters` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Categories
CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL UNIQUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Registries
CREATE TABLE IF NOT EXISTS `registries` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `start_time` TIMESTAMP NOT NULL,
  `end_time` TIMESTAMP NULL,
  `opening_cash` DECIMAL(10, 2) DEFAULT 0.00,
  `closing_cash` DECIMAL(10, 2) DEFAULT 0.00,
  `closing_cash_after_expense` DECIMAL(10, 2) DEFAULT 0.00,
  `status` ENUM('Open', 'Closed') DEFAULT 'Open',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Riders
CREATE TABLE IF NOT EXISTS `riders` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(20),
  `status` ENUM('Available', 'Busy', 'Offline') DEFAULT 'Available'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Orders
CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `customer_name` VARCHAR(255),
  `customer_phone` VARCHAR(20),
  `delivery_address` TEXT,
  `table_number` VARCHAR(50),
  `table_id` INT,
  `waiter_id` INT,
  `rider_id` INT,
  `type` ENUM('Dine-in', 'Takeaway', 'Delivery') DEFAULT 'Dine-in',
  `status` ENUM('Pending', 'Preparing', 'Ready', 'Completed', 'Refunded', 'Cancelled') DEFAULT 'Pending',
  `payment_status` ENUM('Pending', 'Paid') DEFAULT 'Pending',
  `payment_method` VARCHAR(255) DEFAULT 'Cash',
  `payment_type` VARCHAR(50) DEFAULT 'Cash',
  `registry_id` INT,
  `subtotal` DECIMAL(10, 2) DEFAULT 0.00,
  `discount` DECIMAL(10, 2) DEFAULT 0.00,
  `service_charges` DECIMAL(10, 2) DEFAULT 0.00,
  `gst` DECIMAL(10, 2) DEFAULT 0.00,
  `delivery_charges` DECIMAL(10, 2) DEFAULT 0.00,
  `total` DECIMAL(10, 2) DEFAULT 0.00,
  `cancel_reason` TEXT,
  `remarks` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`registry_id`) REFERENCES `registries`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Items
CREATE TABLE IF NOT EXISTS `items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `price` DECIMAL(10, 2) NOT NULL,
  `category_id` INT,
  `is_available` BOOLEAN DEFAULT TRUE,
  FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Order Items
CREATE TABLE IF NOT EXISTS `order_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT,
  `item_id` INT,
  `item_name` VARCHAR(255),
  `quantity` INT DEFAULT 1,
  `unit_price` DECIMAL(10, 2) DEFAULT 0.00,
  `price` DECIMAL(10, 2) DEFAULT 0.00,
  `discount` DECIMAL(10, 2) DEFAULT 0.00,
  `line_total` DECIMAL(10, 2) DEFAULT 0.00,
  `note` TEXT,
  FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Deals
CREATE TABLE IF NOT EXISTS `deals` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `discount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `is_active` BOOLEAN DEFAULT TRUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Deal Categories
CREATE TABLE IF NOT EXISTS `deal_categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `deal_id` INT NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `quantity` INT DEFAULT 1,
  FOREIGN KEY (`deal_id`) REFERENCES `deals`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Deal Category Items
CREATE TABLE IF NOT EXISTS `deal_category_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `deal_category_id` INT NOT NULL,
  `item_id` INT NOT NULL,
  FOREIGN KEY (`deal_category_id`) REFERENCES `deal_categories`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Expense Categories
CREATE TABLE IF NOT EXISTS `expense_categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL UNIQUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Expenses
CREATE TABLE IF NOT EXISTS `expenses` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `description` VARCHAR(255) NOT NULL,
  `amount` DECIMAL(10, 2) NOT NULL,
  `category` VARCHAR(100),
  `registry_id` INT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`registry_id`) REFERENCES `registries`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Refunds
CREATE TABLE IF NOT EXISTS `refunds` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT,
  `amount` DECIMAL(10, 2) NOT NULL,
  `reason` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Customers
CREATE TABLE IF NOT EXISTS `customers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(20) UNIQUE,
  `address` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Payment Methods
CREATE TABLE IF NOT EXISTS `payment_methods` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL UNIQUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. Payment Accounts
CREATE TABLE IF NOT EXISTS `payment_accounts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `payment_method_id` INT NOT NULL,
  `account_number` VARCHAR(255) NOT NULL,
  `account_label` VARCHAR(255),
  `is_active` BOOLEAN DEFAULT TRUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`payment_method_id`) REFERENCES `payment_methods`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. Settings
CREATE TABLE IF NOT EXISTS `settings` (
  `key_name` VARCHAR(255) PRIMARY KEY,
  `value` LONGTEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. Order Payments
CREATE TABLE IF NOT EXISTS `order_payments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL,
  `registry_id` INT,
  `payment_type` VARCHAR(50) NOT NULL,
  `account_id` INT,
  `amount` DECIMAL(10, 2) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`registry_id`) REFERENCES `registries`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`account_id`) REFERENCES `payment_accounts`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. Other Sale Categories
CREATE TABLE IF NOT EXISTS `other_sale_categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL UNIQUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 21. Other Sales
CREATE TABLE IF NOT EXISTS `other_sales` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `category_id` INT NOT NULL,
  `amount` DECIMAL(10, 2) NOT NULL,
  `note` TEXT,
  `registry_id` INT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`category_id`) REFERENCES `other_sale_categories`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`registry_id`) REFERENCES `registries`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Initial Seed Data
INSERT IGNORE INTO `waiters` (`id`, `name`) VALUES 
(1, 'Waiter 1'),
(2, 'Waiter 2'),
(3, 'Waiter 3');

INSERT IGNORE INTO `tables_info` (`id`, `table_number`, `capacity`, `status`) VALUES 
(1, 'T1', 4, 'Available'),
(2, 'T2', 4, 'Available'),
(3, 'T3', 6, 'Available'),
(4, 'T4', 2, 'Available'),
(5, 'T5', 8, 'Available');

INSERT IGNORE INTO `categories` (`id`, `name`) VALUES 
(1, 'Meals'),
(2, 'Drinks'),
(3, 'Desserts'),
(4, 'Sides');

INSERT IGNORE INTO `expense_categories` (`id`, `name`) VALUES 
(1, 'General'),
(2, 'Inventory'),
(3, 'Salaries'),
(4, 'Utilities'),
(5, 'Maintenance');

INSERT IGNORE INTO `payment_methods` (`id`, `name`) VALUES 
(1, 'Cash'),
(2, 'Online'),
(3, 'Card');

INSERT IGNORE INTO `settings` (`key_name`, `value`) VALUES 
('shop_name', 'Next Chef'),
('shop_address', 'Restaurant Address'),
('shop_phone', '0300-0000000'),
('shop_logo', ''),
('receipt_remarks', 'Thank you for dining with us!');

SET FOREIGN_KEY_CHECKS = 1;
