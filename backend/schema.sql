-- ============================================================
-- BRGY-FineTrack — Full Schema
-- Run once to initialise a fresh database.
-- Drop order respects FK constraints (children first).
-- ============================================================

-- Drop tables in reverse dependency order
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS user_preferences;
DROP TABLE IF EXISTS incident_reports;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS fines;
DROP TABLE IF EXISTS violations;
DROP TABLE IF EXISTS violation_types;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS residents;
DROP TABLE IF EXISTS tanods;
DROP TABLE IF EXISTS captains;

-- ── Entity tables (no FKs) ──────────────────────────────────

CREATE TABLE IF NOT EXISTS captains (
  captain_id  INT          AUTO_INCREMENT PRIMARY KEY,
  full_name   VARCHAR(100) NOT NULL,
  contact_no  VARCHAR(20)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tanods (
  tanod_id   INT          AUTO_INCREMENT PRIMARY KEY,
  full_name  VARCHAR(100) NOT NULL,
  contact_no VARCHAR(20)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS residents (
  resident_id INT          AUTO_INCREMENT PRIMARY KEY,
  full_name   VARCHAR(100) NOT NULL,
  address     VARCHAR(255) NOT NULL,
  contact_no  VARCHAR(20),
  email       VARCHAR(100),
  photo_url   VARCHAR(500),
  verified    BOOLEAN      DEFAULT FALSE,
  verified_by INT          NULL,
  verified_at TIMESTAMP    NULL
) ENGINE=InnoDB;

-- ── Users ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
  user_id       INT          AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  role          ENUM('captain','tanod','resident') NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  entity_id     INT          NOT NULL,
  created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ── Violation catalogue ────────────────────────────────────

CREATE TABLE IF NOT EXISTS violation_types (
  type_id      INT            AUTO_INCREMENT PRIMARY KEY,
  type_name    VARCHAR(100)   NOT NULL,
  default_fine DECIMAL(10,2)  NOT NULL
) ENGINE=InnoDB;

-- ── Violations ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS violations (
  violation_id   INT  AUTO_INCREMENT PRIMARY KEY,
  resident_id    INT  NOT NULL,
  tanod_id       INT  NOT NULL,
  captain_id     INT  NULL,
  type_id        INT  NOT NULL,
  violation_date DATE NOT NULL,
  severity       ENUM('Minor','Major')                              DEFAULT 'Major',
  status         ENUM('Pending Approval','Awaiting Payment','Closed/Settled') DEFAULT 'Pending Approval',
  payment_method ENUM('None','Cash','Online')                       DEFAULT 'None',
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (resident_id) REFERENCES residents(resident_id) ON DELETE CASCADE,
  FOREIGN KEY (tanod_id)    REFERENCES tanods(tanod_id)       ON DELETE CASCADE,
  FOREIGN KEY (captain_id)  REFERENCES users(user_id)         ON DELETE SET NULL,
  FOREIGN KEY (type_id)     REFERENCES violation_types(type_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ── Fines ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS fines (
  fine_id      INT           AUTO_INCREMENT PRIMARY KEY,
  violation_id INT           NOT NULL,
  amount       DECIMAL(10,2) NOT NULL,
  fine_status  ENUM('unpaid','paid') DEFAULT 'unpaid',
  issued_date  DATE          DEFAULT (CURRENT_DATE),
  FOREIGN KEY (violation_id) REFERENCES violations(violation_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ── Payments ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS payments (
  payment_id     INT           AUTO_INCREMENT PRIMARY KEY,
  fine_id        INT           NOT NULL,
  received_by    INT           NULL,
  amount_paid    DECIMAL(10,2) NOT NULL,
  payment_date   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  payment_method ENUM('gcash','bdo','maya','cash') NOT NULL,
  FOREIGN KEY (fine_id)     REFERENCES fines(fine_id)  ON DELETE CASCADE,
  FOREIGN KEY (received_by) REFERENCES users(user_id)  ON DELETE SET NULL
) ENGINE=InnoDB;

-- ── Audit logs ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS audit_logs (
  log_id        INT          AUTO_INCREMENT PRIMARY KEY,
  user_id       INT          NOT NULL,
  action        VARCHAR(100) NOT NULL,
  target_entity VARCHAR(50),
  target_id     INT,
  details       TEXT,
  created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ── User preferences ───────────────────────────────────────

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id        INT     PRIMARY KEY,
  email_enabled  BOOLEAN DEFAULT TRUE,
  sms_enabled    BOOLEAN DEFAULT FALSE,
  in_app_enabled BOOLEAN DEFAULT TRUE,
  updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ── Notifications ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS notifications (
  notification_id INT          AUTO_INCREMENT PRIMARY KEY,
  user_id         INT          NOT NULL,
  title           VARCHAR(150) NOT NULL,
  message         TEXT         NOT NULL,
  type            VARCHAR(20)  DEFAULT 'info',
  is_read         BOOLEAN      DEFAULT FALSE,
  ref_type        VARCHAR(50)  NULL,
  ref_id          INT          NULL,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ── Incident & Blotter Reports ────────────────────────────

CREATE TABLE IF NOT EXISTS incident_reports (
  report_id      INT          AUTO_INCREMENT PRIMARY KEY,
  resident_id    INT          NOT NULL,
  type           VARCHAR(100) NOT NULL,
  description    TEXT         NOT NULL,
  attachment_url VARCHAR(500),
  is_blotter     BOOLEAN      DEFAULT FALSE,
  status         ENUM('Pending', 'Under Review', 'Resolved', 'Dismissed') DEFAULT 'Pending',
  anonymous      BOOLEAN      DEFAULT FALSE,
  created_at     TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (resident_id) REFERENCES residents(resident_id) ON DELETE CASCADE
) ENGINE=InnoDB;
