import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const dbHost = process.env.DB_HOST || '127.0.0.1';
const dbPort = parseInt(process.env.DB_PORT || '3306', 10);
const dbUser = process.env.DB_USER || 'root';
const dbPassword = process.env.DB_PASSWORD;
const dbName = process.env.DB_NAME || 'ffufsa';

export async function initDatabase() {
  console.log(`[DB INIT] Connecting to MySQL at ${dbHost}:${dbPort} as ${dbUser}...`);

  const connection = await mysql.createConnection({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: dbPassword,
  });

  try {
    console.log(`[DB INIT] Ensuring database '${dbName}' exists...`);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    await connection.query(`USE \`${dbName}\`;`);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
        avatar_url VARCHAR(500) NULL,
        is_verified TINYINT(1) NOT NULL DEFAULT 0,
        verification_token VARCHAR(128) NULL,
        verification_token_expires_at TIMESTAMP NULL,
        last_verified_at TIMESTAMP NULL,
        weekly_verification_code VARCHAR(10) NULL,
        weekly_code_expires_at TIMESTAMP NULL,
        reset_password_token VARCHAR(128) NULL,
        reset_password_expires_at TIMESTAMP NULL,
        kelviq_customer_id VARCHAR(128) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_email (email),
        INDEX idx_verification_token (verification_token),
        INDEX idx_reset_password_token (reset_password_token)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS user_sessions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        session_id VARCHAR(128) NOT NULL UNIQUE,
        user_id INT NOT NULL,
        ip_address VARCHAR(45) NULL,
        user_agent TEXT NULL,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_session_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_session_id (session_id),
        INDEX idx_session_user (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS subscriptions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        plan_name VARCHAR(100) NOT NULL DEFAULT 'Pro',
        billing_cycle ENUM('monthly', 'yearly') NOT NULL DEFAULT 'monthly',
        status ENUM('active', 'canceled', 'expired', 'past_due') NOT NULL DEFAULT 'active',
        price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        tools_accessible JSON NULL,
        start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        end_date TIMESTAMP NULL,
        warning_email_sent_at TIMESTAMP NULL,
        canceled_at TIMESTAMP NULL,
        kelviq_subscription_id VARCHAR(128) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_sub_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_sub_user (user_id),
        INDEX idx_sub_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_number VARCHAR(64) NOT NULL UNIQUE,
        user_id INT NOT NULL,
        item_type ENUM('subscription', 'digital_product', 'business_tool') NOT NULL,
        item_id VARCHAR(100) NOT NULL,
        item_title VARCHAR(255) NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        payment_method VARCHAR(50) NOT NULL DEFAULT 'kelviq',
        payment_status ENUM('pending', 'completed', 'failed', 'refunded') NOT NULL DEFAULT 'pending',
        transaction_id VARCHAR(255) NULL,
        sender_name VARCHAR(150) NULL,
        sender_account VARCHAR(100) NULL,
        proof_image VARCHAR(500) NULL,
        admin_notes TEXT NULL,
        verified_at TIMESTAMP NULL,
        verified_by INT NULL,
        transaction_date VARCHAR(30) NULL,
        transaction_time VARCHAR(20) NULL,
        kelviq_checkout_session_id VARCHAR(128) NULL,
        kelviq_subscription_id VARCHAR(128) NULL,
        tool_name VARCHAR(50) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_orders_user (user_id),
        INDEX idx_order_number (order_number)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS \`user_databases&businesses\` (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        tool_name VARCHAR(100) NOT NULL DEFAULT 'storedude',
        plan_name VARCHAR(100) NULL DEFAULT 'Pro',
        billing_cycle ENUM('monthly', 'yearly') NULL DEFAULT 'monthly',
        start_date TIMESTAMP NULL,
        end_date TIMESTAMP NULL,
        business_name VARCHAR(255) NOT NULL,
        database_name VARCHAR(100) NOT NULL UNIQUE,
        status ENUM('active', 'inactive', 'suspended', 'purged') NOT NULL DEFAULT 'active',
        scheduled_deletion_date TIMESTAMP NULL DEFAULT NULL,
        kelviq_subscription_id VARCHAR(128) NULL,
        config JSON NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_user_db_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user_db_user (user_id),
        INDEX idx_user_db_tool (tool_name),
        INDEX idx_user_db_name (database_name),
        INDEX idx_user_db_status (status),
        INDEX idx_user_db_deletion (scheduled_deletion_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS upgrade_staging_sessions (
        token VARCHAR(64) PRIMARY KEY,
        user_id INT NULL,
        sqlite_file_path VARCHAR(500) NULL,
        status ENUM('pending', 'consumed', 'discarded', 'expired') DEFAULT 'pending',
        metadata JSON NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_upgrade_token (token),
        INDEX idx_upgrade_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS time_machine_otp_sessions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        tool_name VARCHAR(50) NULL,
        database_name VARCHAR(100) NOT NULL,
        target_timestamp DATETIME NOT NULL,
        code VARCHAR(255) NOT NULL,
        expires_at DATETIME NOT NULL,
        status ENUM('pending', 'verified', 'expired', 'undone') DEFAULT 'pending',
        safety_file VARCHAR(500) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_tm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_tm_user (user_id),
        INDEX idx_tm_db (database_name),
        INDEX idx_tm_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS kelviq_webhook_events (
        id INT AUTO_INCREMENT PRIMARY KEY,
        event_id VARCHAR(128) NOT NULL UNIQUE,
        event_type VARCHAR(100) NOT NULL,
        payload_json LONGTEXT NULL,
        processed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_kelviq_event_type (event_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    const ensureColumn = async (tableName, columnName, ddl) => {
      try {
        const [cols] = await connection.query(`SHOW COLUMNS FROM \`${tableName}\` LIKE ?`, [columnName]);
        if (cols.length === 0) {
          await connection.query(`ALTER TABLE \`${tableName}\` ADD COLUMN ${ddl}`);
        }
      } catch (colErr) {
        console.warn(`[DB INIT] Column check notice (${tableName}.${columnName}):`, colErr.message);
      }
    };

    await ensureColumn('users', 'kelviq_customer_id', 'kelviq_customer_id VARCHAR(128) NULL');
    await ensureColumn('user_databases&businesses', 'plan_name', "plan_name VARCHAR(100) NULL DEFAULT 'Pro'");
    await ensureColumn('user_databases&businesses', 'billing_cycle', "billing_cycle ENUM('monthly', 'yearly') NULL DEFAULT 'monthly'");
    await ensureColumn('user_databases&businesses', 'start_date', 'start_date TIMESTAMP NULL');
    await ensureColumn('user_databases&businesses', 'end_date', 'end_date TIMESTAMP NULL');
    await ensureColumn('user_databases&businesses', 'kelviq_subscription_id', 'kelviq_subscription_id VARCHAR(128) NULL');
    await ensureColumn('orders', 'kelviq_checkout_session_id', 'kelviq_checkout_session_id VARCHAR(128) NULL');
    await ensureColumn('orders', 'kelviq_subscription_id', 'kelviq_subscription_id VARCHAR(128) NULL');
    await ensureColumn('orders', 'tool_name', 'tool_name VARCHAR(50) NULL');
    await ensureColumn('subscriptions', 'kelviq_subscription_id', 'kelviq_subscription_id VARCHAR(128) NULL');

    // Normalize tool_name by database_name prefix
    await connection.query(`UPDATE \`user_databases&businesses\` SET tool_name = 'storedude' WHERE database_name LIKE 'storedude_%' AND (tool_name IS NULL OR tool_name = '' OR tool_name != 'storedude')`);
    await connection.query(`UPDATE \`user_databases&businesses\` SET tool_name = 'nextchef' WHERE database_name LIKE 'nextchef_%' AND (tool_name IS NULL OR tool_name = '' OR tool_name != 'nextchef')`);
    await connection.query(`UPDATE \`user_databases&businesses\` SET tool_name = 'pharma' WHERE database_name LIKE 'pharma_%' AND (tool_name IS NULL OR tool_name = '' OR tool_name != 'pharma')`);
    await connection.query(`UPDATE \`user_databases&businesses\` SET tool_name = 'weaving' WHERE (database_name LIKE 'weavemaster_%' OR database_name LIKE 'weaving_%') AND (tool_name IS NULL OR tool_name = '' OR tool_name != 'weaving')`);

    console.log(`[DB INIT] All tables initialized successfully in '${dbName}'.`);
  } catch (err) {
    console.error(`[DB INIT ERROR] Failed to initialize database:`, err);
    throw err;
  } finally {
    await connection.end();
  }
}

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('server/db/init.js')) {
  initDatabase()
    .then(() => {
      console.log(`[DB INIT] Database setup completed successfully.`);
      process.exit(0);
    })
    .catch((err) => {
      console.error(`[DB INIT] Initialization failed:`, err);
      process.exit(1);
    });
}
