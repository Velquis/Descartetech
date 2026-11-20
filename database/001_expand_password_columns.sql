USE descartetech;

-- O backend usa bcryptjs. Um hash bcrypt ocupa 60 caracteres.
-- VARCHAR(255) permite armazenar o hash com margem para futuras mudanças.
ALTER TABLE cliente
  MODIFY senha VARCHAR(255) NOT NULL;

ALTER TABLE ponto_coleta
  MODIFY senha VARCHAR(255) NOT NULL;

ALTER TABLE cooperativa
  MODIFY senha VARCHAR(255) NOT NULL;
