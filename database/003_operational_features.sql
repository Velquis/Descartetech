USE descartetech;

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
  material VARCHAR(80) NOT NULL,
  aceito TINYINT(1) NOT NULL DEFAULT 1,
  peso_kg DECIMAL(10, 2) NOT NULL DEFAULT 0,
  PRIMARY KEY (fk_pontoColeta_cnpj, material),
  CONSTRAINT fk_material_ponto FOREIGN KEY (fk_pontoColeta_cnpj)
    REFERENCES ponto_coleta (cnpj) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS ponto_oferta (
  id INT NOT NULL AUTO_INCREMENT,
  fk_pontoColeta_cnpj CHAR(14) NOT NULL,
  desconto INT NOT NULL,
  categoria VARCHAR(100) NOT NULL,
  codigo VARCHAR(10) NOT NULL,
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
  fk_cliente_cpf CHAR(11) NOT NULL,
  fk_pontoColeta_cnpj CHAR(14) NOT NULL,
  itens JSON NOT NULL,
  status ENUM('Pendente', 'Validado', 'Expirado', 'Cancelado') NOT NULL DEFAULT 'Pendente',
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expira_em DATETIME NOT NULL,
  validado_em DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_solicitacao_token (token),
  KEY idx_solicitacao_cliente (fk_cliente_cpf),
  KEY idx_solicitacao_ponto (fk_pontoColeta_cnpj),
  KEY idx_solicitacao_status (status),
  CONSTRAINT fk_solicitacao_cliente FOREIGN KEY (fk_cliente_cpf)
    REFERENCES cliente (cpf),
  CONSTRAINT fk_solicitacao_ponto FOREIGN KEY (fk_pontoColeta_cnpj)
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

ALTER TABLE cupom
  ADD COLUMN IF NOT EXISTS desconto INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS categoria VARCHAR(100) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS resgatado_em DATETIME DEFAULT NULL;

ALTER TABLE cupom
  MODIFY COLUMN `Status` ENUM('Validando', 'Válido', 'Inválido', 'Vencido', 'Usado')
    NOT NULL DEFAULT 'Validando';

ALTER TABLE retirada_agenda
  ADD COLUMN IF NOT EXISTS placa VARCHAR(7) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS periodo ENUM('morning', 'afternoon') DEFAULT NULL;

ALTER TABLE descarte
  MODIFY COLUMN peso FLOAT NOT NULL DEFAULT 0;
