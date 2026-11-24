create database descartetech;
use descartetech;

create table cliente (
  id int not null auto_increment,
  cpf char(11) null,
  nome varchar(100) not null,
  idade varchar(3) null,
  email varchar(100) not null,
  senha varchar(255) not null,
  telefone char(11) not null,
  descarte_diario varchar(100) null,
  foto_url varchar(255) null,
  cep char(8) not null,
  rua varchar(150) not null,
  numero varchar(20) not null,
  complemento varchar(100) null,
  bairro varchar(100) not null,
  cidade varchar(100) not null,
  uf char(2) not null,
  criado_em timestamp not null default current_timestamp,
  atualizado_em timestamp not null default current_timestamp on update current_timestamp,
  primary key (id),
  unique key uk_cliente_cpf (cpf),
  unique key uk_cliente_email (email)
);

create table ponto_coleta (
  cnpj char(14) not null,
  nome varchar(100) not null,
  email varchar(100) not null,
  senha varchar(255) not null,
  telefone char(11) not null,
  capacidade_total decimal(10,2) not null default 1000.00,
  capacidade_restante decimal(10,2) not null default 1000.00,
  hora_abre time null,
  hora_fecha time null,
  dia_aberto date null,
  cep char(8) not null,
  rua varchar(150) not null,
  numero varchar(20) not null,
  complemento varchar(100) null,
  bairro varchar(100) not null,
  cidade varchar(100) not null,
  uf char(2) not null,
  criado_em timestamp not null default current_timestamp,
  atualizado_em timestamp not null default current_timestamp on update current_timestamp,
  primary key (cnpj),
  unique key uk_ponto_coleta_email (email),
  constraint chk_ponto_capacidade check (
    capacidade_total > 0 and capacidade_restante >= 0
    and capacidade_restante <= capacidade_total
  )
);

create table cooperativa (
  cnpj char(14) not null,
  nome varchar(100) not null,
  email varchar(100) not null,
  senha varchar(255) not null,
  telefone char(11) not null,
  total_retirado decimal(10,2) not null default 0.00,
  cep char(8) not null,
  rua varchar(150) not null,
  numero varchar(20) not null,
  complemento varchar(100) null,
  bairro varchar(100) not null,
  cidade varchar(100) not null,
  uf char(2) not null,
  criado_em timestamp not null default current_timestamp,
  atualizado_em timestamp not null default current_timestamp on update current_timestamp,
  primary key (cnpj),
  unique key uk_cooperativa_email (email)
);

create table ponto_app (
  id int not null auto_increment,
  fk_pontoColeta_cnpj char(14) not null,
  primary key (id),
  unique key uk_ponto_app_cnpj (fk_pontoColeta_cnpj),
  constraint fk_ponto_app_ponto
    foreign key (fk_pontoColeta_cnpj) references ponto_coleta (cnpj)
    on delete cascade
);

create table ponto_coordenada (
  fk_pontoColeta_cnpj char(14) not null,
  latitude decimal(10,7) not null,
  longitude decimal(10,7) not null,
  atualizado_em timestamp not null default current_timestamp on update current_timestamp,
  primary key (fk_pontoColeta_cnpj),
  constraint fk_coordenada_ponto
    foreign key (fk_pontoColeta_cnpj) references ponto_coleta (cnpj)
    on delete cascade
);

create table ponto_material (
  fk_pontoColeta_cnpj char(14) not null,
  material varchar(100) not null,
  aceito tinyint(1) not null default 1,
  peso_kg decimal(10,2) not null default 0.00,
  primary key (fk_pontoColeta_cnpj, material),
  constraint fk_material_ponto
    foreign key (fk_pontoColeta_cnpj) references ponto_coleta (cnpj)
    on delete cascade
);

create table ponto_material_total (
  fk_pontoColeta_cnpj char(14) not null,
  material varchar(80) not null,
  peso_kg decimal(10,2) not null default 0.00,
  primary key (fk_pontoColeta_cnpj, material),
  constraint fk_material_total_ponto
    foreign key (fk_pontoColeta_cnpj) references ponto_coleta (cnpj)
    on delete cascade
);

create table ponto_oferta (
  id int not null auto_increment,
  fk_pontoColeta_cnpj char(14) not null,
  desconto int not null,
  categoria varchar(100) not null,
  codigo varchar(12) not null,
  validade_dias int not null,
  quantidade int not null,
  ativo tinyint(1) not null default 1,
  criado_em timestamp not null default current_timestamp,
  primary key (id),
  unique key uk_oferta_codigo (codigo),
  unique key uk_oferta_ponto (fk_pontoColeta_cnpj),
  constraint chk_oferta_desconto check (desconto between 1 and 100),
  constraint chk_oferta_validade check (validade_dias > 0),
  constraint chk_oferta_quantidade check (quantidade > 0),
  constraint fk_oferta_ponto
    foreign key (fk_pontoColeta_cnpj) references ponto_coleta (cnpj)
    on delete cascade
);

create table descarte_solicitacao (
  id int not null auto_increment,
  token char(64) not null,
  codigo_alternativo char(6) not null,
  fk_cliente_id int not null,
  fk_pontoColeta_cnpj char(14) not null,
  itens json not null,
  peso_estimado decimal(10,2) not null,
  status enum('Pendente', 'Validado', 'Expirado', 'Cancelado') not null default 'Pendente',
  criado_em timestamp not null default current_timestamp,
  expira_em datetime not null,
  validado_em datetime null,
  primary key (id),
  unique key uk_solicitacao_token (token),
  unique key uk_solicitacao_codigo (codigo_alternativo),
  key idx_solicitacao_cliente (fk_cliente_id),
  key idx_solicitacao_ponto (fk_pontoColeta_cnpj),
  key idx_solicitacao_status (status),
  constraint chk_solicitacao_peso check (peso_estimado > 0),
  constraint fk_solicitacao_cliente_id
    foreign key (fk_cliente_id) references cliente (id),
  constraint fk_solicitacao_ponto
    foreign key (fk_pontoColeta_cnpj) references ponto_coleta (cnpj)
);

create table descarte_registro (
  id int not null auto_increment,
  fk_cliente_id int not null,
  fk_pontoColeta_cnpj char(14) not null,
  peso decimal(10,2) not null,
  itens json not null,
  criado_em timestamp not null default current_timestamp,
  primary key (id),
  key idx_registro_cliente (fk_cliente_id),
  key idx_registro_ponto (fk_pontoColeta_cnpj),
  constraint chk_registro_peso check (peso > 0),
  constraint fk_registro_cliente
    foreign key (fk_cliente_id) references cliente (id),
  constraint fk_registro_ponto
    foreign key (fk_pontoColeta_cnpj) references ponto_coleta (cnpj)
);

create table cupom_app (
  id int not null auto_increment,
  fk_cliente_id int not null,
  fk_pontoColeta_cnpj char(14) not null,
  desconto int not null,
  categoria varchar(100) not null,
  codigo varchar(12) not null,
  validade datetime not null,
  status enum('Válido', 'Usado', 'Vencido') not null default 'Válido',
  criado_em timestamp not null default current_timestamp,
  resgatado_em datetime null,
  primary key (id),
  key idx_cupom_app_cliente (fk_cliente_id),
  key idx_cupom_app_ponto (fk_pontoColeta_cnpj),
  key idx_cupom_app_codigo (codigo),
  key idx_cupom_app_status_validade (status, validade),
  constraint fk_cupom_app_cliente
    foreign key (fk_cliente_id) references cliente (id),
  constraint fk_cupom_app_ponto
    foreign key (fk_pontoColeta_cnpj) references ponto_coleta (cnpj)
);

create table retirada_agenda (
  id int not null auto_increment,
  validade date not null,
  data date not null,
  hora datetime not null,
  status enum('Agendada', 'Confirmada', 'Concluída', 'Cancelada') not null default 'Agendada',
  fk_pontoColeta_cnpj char(14) not null,
  fk_cooperativa_cnpj char(14) not null,
  placa varchar(7) null,
  periodo enum('morning', 'afternoon') null,
  criado_em timestamp not null default current_timestamp,
  primary key (id),
  key idx_retirada_ponto_status (fk_pontoColeta_cnpj, status),
  key idx_retirada_cooperativa (fk_cooperativa_cnpj),
  constraint fk_retiradaPontoColeta_cnpj
    foreign key (fk_pontoColeta_cnpj) references ponto_coleta (cnpj),
  constraint fk_retiradaCooperativa_cnpj
    foreign key (fk_cooperativa_cnpj) references cooperativa (cnpj)
);

create table alerta_retirada (
  id int not null auto_increment,
  fk_pontoColeta_cnpj char(14) not null,
  status enum('Pendente', 'Agendado', 'Concluido', 'Cancelado') not null default 'Pendente',
  criado_em timestamp not null default current_timestamp,
  primary key (id),
  key idx_alerta_status (status),
  key idx_alerta_ponto_status (fk_pontoColeta_cnpj, status),
  constraint fk_alerta_ponto
    foreign key (fk_pontoColeta_cnpj) references ponto_coleta (cnpj)
    on delete cascade
);

create table password_reset_tokens (
  token_hash char(64) not null primary key,
  role varchar(16) not null,
  account_id varchar(64) not null,
  expires_at datetime not null,
  created_at timestamp not null default current_timestamp,
  index idx_password_reset_account (role, account_id),
  index idx_password_reset_expiration (expires_at)
);

select * from ponto_coleta;
select * from cliente;
select * from cooperativa;