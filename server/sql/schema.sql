-- CampusLoop database schema
-- Safe to run more than once: it never drops or deletes anything.

CREATE TABLE IF NOT EXISTS students (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name     VARCHAR(100) NOT NULL,
  roll_number   VARCHAR(30)  NOT NULL,
  email         VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_students_email (email),
  UNIQUE KEY uq_students_roll (roll_number)
);
CREATE TABLE IF NOT EXISTS items (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  seller_id        INT UNSIGNED NOT NULL,
  title            VARCHAR(120) NOT NULL,
  description      TEXT NOT NULL,
  category         ENUM('books','calculators','lab_equipment','stationery','accessories','electronics','other') NOT NULL,
  item_condition   ENUM('new','like_new','good','fair') NOT NULL,
  transaction_type ENUM('sell','borrow') NOT NULL,
  price            DECIMAL(10,2) NULL,
  borrow_terms     VARCHAR(255) NULL,
  availability_info VARCHAR(255) NULL,
  image_filename   VARCHAR(255) NOT NULL,
  status           ENUM('available','reserved','sold','lent','unlisted') NOT NULL DEFAULT 'available',
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_items_seller (seller_id),
  KEY idx_items_status_category (status, category),
  KEY idx_items_created (created_at),
  CONSTRAINT fk_items_seller FOREIGN KEY (seller_id) REFERENCES students (id)
);
CREATE TABLE IF NOT EXISTS requests (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  item_id      INT UNSIGNED NOT NULL,
  requester_id INT UNSIGNED NOT NULL,
  note         VARCHAR(255) NULL,
  status       ENUM('pending','accepted','rejected','cancelled','completed') NOT NULL DEFAULT 'pending',
  -- 1 while the request is active (pending or accepted), NULL otherwise.
  -- Together with the UNIQUE key below, this stops a student from having
  -- two active requests on the same item, while keeping old history rows.
  active_flag  TINYINT GENERATED ALWAYS AS (IF(status IN ('pending','accepted'), 1, NULL)) STORED,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_one_active_request (item_id, requester_id, active_flag),
  KEY idx_requests_requester (requester_id),
  KEY idx_requests_item_status (item_id, status),
  CONSTRAINT fk_requests_item FOREIGN KEY (item_id) REFERENCES items (id),
  CONSTRAINT fk_requests_requester FOREIGN KEY (requester_id) REFERENCES students (id)
);
CREATE TABLE IF NOT EXISTS conversations (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  request_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_conversation_request (request_id),
  CONSTRAINT fk_conversations_request FOREIGN KEY (request_id) REFERENCES requests (id)
);

CREATE TABLE IF NOT EXISTS messages (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  conversation_id INT UNSIGNED NOT NULL,
  sender_id       INT UNSIGNED NOT NULL,
  body            VARCHAR(1000) NOT NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_messages_conversation (conversation_id, id),
  CONSTRAINT fk_messages_conversation FOREIGN KEY (conversation_id) REFERENCES conversations (id),
  CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES students (id)
);