-- Tokens temporários de redefinição de senha.
-- Execute esta migração uma única vez no banco descartetech.

CREATE TABLE password_reset_tokens (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,
  role VARCHAR(16) NOT NULL,
  account_id VARCHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_password_reset_account (role, account_id),
  INDEX idx_password_reset_expiration (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
