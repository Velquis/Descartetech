USE descartetech;

CREATE TABLE IF NOT EXISTS ponto_app (
  id INT NOT NULL AUTO_INCREMENT,
  fk_pontoColeta_cnpj CHAR(14) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_ponto_app_cnpj (fk_pontoColeta_cnpj),
  CONSTRAINT fk_ponto_app_ponto FOREIGN KEY (fk_pontoColeta_cnpj)
    REFERENCES ponto_coleta (cnpj) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT IGNORE INTO ponto_app (fk_pontoColeta_cnpj)
SELECT cnpj FROM ponto_coleta;

CREATE TABLE IF NOT EXISTS ponto_coordenada (
  fk_pontoColeta_cnpj CHAR(14) NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (fk_pontoColeta_cnpj),
  CONSTRAINT fk_coordenada_ponto FOREIGN KEY (fk_pontoColeta_cnpj)
    REFERENCES ponto_coleta (cnpj) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS ponto_material (
  fk_pontoColeta_cnpj CHAR(14) NOT NULL,
  material VARCHAR(100) NOT NULL,
  aceito TINYINT(1) NOT NULL DEFAULT 1,
  peso_kg DECIMAL(10, 2) NOT NULL DEFAULT 0,
  PRIMARY KEY (fk_pontoColeta_cnpj, material),
  CONSTRAINT fk_material_ponto FOREIGN KEY (fk_pontoColeta_cnpj)
    REFERENCES ponto_coleta (cnpj) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS ponto_material_total (
  fk_pontoColeta_cnpj CHAR(14) NOT NULL,
  material VARCHAR(80) NOT NULL,
  peso_kg DECIMAL(10, 2) NOT NULL DEFAULT 0,
  PRIMARY KEY (fk_pontoColeta_cnpj, material),
  CONSTRAINT fk_material_total_ponto FOREIGN KEY (fk_pontoColeta_cnpj)
    REFERENCES ponto_coleta (cnpj) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS ponto_oferta (
  id INT NOT NULL AUTO_INCREMENT,
  fk_pontoColeta_cnpj CHAR(14) NOT NULL,
  desconto INT NOT NULL,
  categoria VARCHAR(100) NOT NULL,
  codigo VARCHAR(12) NOT NULL,
  validade_dias INT NOT NULL,
  quantidade INT NOT NULL,
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_oferta_codigo (codigo),
  UNIQUE KEY uk_oferta_ponto (fk_pontoColeta_cnpj),
  CONSTRAINT fk_oferta_ponto FOREIGN KEY (fk_pontoColeta_cnpj)
    REFERENCES ponto_coleta (cnpj) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS descarte_solicitacao (
  id INT NOT NULL AUTO_INCREMENT,
  token CHAR(64) NOT NULL,
  codigo_alternativo CHAR(6) NOT NULL,
  fk_cliente_id INT NOT NULL,
  fk_pontoColeta_cnpj CHAR(14) NOT NULL,
  itens JSON NOT NULL,
  peso_estimado DECIMAL(10, 2) NOT NULL,
  status ENUM('Pendente', 'Validado', 'Expirado', 'Cancelado') NOT NULL DEFAULT 'Pendente',
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expira_em DATETIME NOT NULL,
  validado_em DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_solicitacao_token (token),
  UNIQUE KEY uk_solicitacao_codigo (codigo_alternativo),
  KEY idx_solicitacao_cliente (fk_cliente_id),
  KEY idx_solicitacao_ponto (fk_pontoColeta_cnpj),
  KEY idx_solicitacao_status (status),
  CONSTRAINT fk_solicitacao_cliente_id FOREIGN KEY (fk_cliente_id)
    REFERENCES cliente (id),
  CONSTRAINT fk_solicitacao_ponto FOREIGN KEY (fk_pontoColeta_cnpj)
    REFERENCES ponto_coleta (cnpj)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS descarte_registro (
  id INT NOT NULL AUTO_INCREMENT,
  fk_cliente_id INT NOT NULL,
  fk_pontoColeta_cnpj CHAR(14) NOT NULL,
  peso DECIMAL(10, 2) NOT NULL,
  itens JSON NOT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_registro_cliente (fk_cliente_id),
  KEY idx_registro_ponto (fk_pontoColeta_cnpj),
  CONSTRAINT fk_registro_cliente FOREIGN KEY (fk_cliente_id)
    REFERENCES cliente (id),
  CONSTRAINT fk_registro_ponto FOREIGN KEY (fk_pontoColeta_cnpj)
    REFERENCES ponto_coleta (cnpj)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS cupom_app (
  id INT NOT NULL AUTO_INCREMENT,
  fk_cliente_id INT NOT NULL,
  fk_pontoColeta_cnpj CHAR(14) NOT NULL,
  desconto INT NOT NULL,
  categoria VARCHAR(100) NOT NULL,
  codigo VARCHAR(12) NOT NULL,
  validade DATETIME NOT NULL,
  status ENUM('Válido', 'Usado', 'Vencido') NOT NULL DEFAULT 'Válido',
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resgatado_em DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_cupom_app_codigo (codigo),
  KEY idx_cupom_app_cliente (fk_cliente_id),
  KEY idx_cupom_app_ponto (fk_pontoColeta_cnpj),
  CONSTRAINT fk_cupom_app_cliente FOREIGN KEY (fk_cliente_id)
    REFERENCES cliente (id),
  CONSTRAINT fk_cupom_app_ponto FOREIGN KEY (fk_pontoColeta_cnpj)
    REFERENCES ponto_coleta (cnpj)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS alerta_retirada (
  id INT NOT NULL AUTO_INCREMENT,
  fk_pontoColeta_cnpj CHAR(14) NOT NULL,
  status ENUM('Pendente', 'Agendado', 'Concluido', 'Cancelado') NOT NULL DEFAULT 'Pendente',
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_alerta_status (status),
  CONSTRAINT fk_alerta_ponto FOREIGN KEY (fk_pontoColeta_cnpj)
    REFERENCES ponto_coleta (cnpj)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

ALTER TABLE retirada_agenda
  ADD COLUMN IF NOT EXISTS placa VARCHAR(7) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS periodo ENUM('morning', 'afternoon') DEFAULT NULL;
