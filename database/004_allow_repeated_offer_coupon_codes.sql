USE descartetech;

-- Um mesmo código promocional do parceiro pode ser emitido para vários clientes.
-- A unicidade continua garantida em ponto_oferta; cupom_app guarda as emissões individuais.
ALTER TABLE cupom_app
  DROP INDEX uk_cupom_app_codigo;
