create database descartetech;
use descartech;

create table cliente(
	cpf char(11) primary key,
    nome varchar(100) not null,
    idade varchar(3) not null,
    email varchar(100) not null,
    senha varchar(20) not null,
    telefone char(11) not null, 
    descarte_diario varchar(100) not null,
    
    -- Endereço
    cidade varchar(100) not null,
    uf char(2) not null,
    bairro varchar(100) not null,
    numero varchar(5) not null,
    complemento varchar(100),
    cep char(8) not null
);

create table ponto_coleta(
	cnpj char(14) primary key,
	nome varchar(100) not null,
	email varchar(100) not null,
    senha varchar(20) not null,
    telefone char(11) not null,
    capacidade_total float not null,
    capacidade_restante float not null,
    
    -- horário de funcionamento
    hora_abre time not null,
    hora_fecha time not null,
    dia_aberto date not null,
    
    -- Endereço
    cidade varchar(100) not null,
    uf char(2) not null,
    bairro varchar(100) not null,
    numero varchar(5) not null,
    complemento varchar(100),
    cep char(8)not null
);

create table cooperativa(
	cnpj char(14) primary key,
	nome varchar(100) not null,
	email varchar(100) not null,
    senha varchar(20) not null,
    telefone char(11) not null,
    total_retirado float not null,
	
	-- Endereço
    cidade varchar(100) not null,
    uf char(2) not null,
    bairro varchar(100) not null,
    numero varchar(5) not null,
    complemento varchar(100),
    cep char(8) not null
);


create table cupom(
	id int auto_increment primary key,
	validade datetime not null,
    codigo varchar(10) not null unique,
    Status enum(
		'Validando', 'Válido', 'Inválido', 'Vencido'
    ) not null default 'Validando',
    
    fk_cliente_cpf char(11) not null,
    fk_pontoColeta_cnpj char(14) not null,
    
    constraint fk_cupom_cliente
        foreign key (fk_cliente_cpf) references cliente(cpf),
    constraint fk_cupom_ponto
        foreign key (fk_pontoColeta_cnpj) references ponto_coleta(cnpj)
);

create table retirada_agenda(
	id int auto_increment primary key,
	validade date not null,
    data date not null,
    hora datetime not null,
    status enum(
		'Agendada', 'Confirmada', 'Concluída', 'Cancelada'
    ) not null default 'Agendada',
    
    fk_pontoColeta_cnpj char(14) not null,
    fk_cooperativa_cnpj char(14) not null,
    
    constraint fk_retiradaPontoColeta_cnpj
		foreign key (fk_pontoColeta_cnpj) references ponto_coleta(cnpj),
	constraint fk_retiradaCooperativa_cnpj
		foreign key (fk_cooperativa_cnpj) references cooperativa(cnpj)
);

create table descarte(
	id int auto_increment primary key,
    peso float not null,
	status enum(
		'Validando', 'Válido', 'Inválido'
    ) not null default 'Validando',
    
    fk_cliente_cpf char(11) not null,
    fk_pontoColeta_cnpj char(14) not null,
    
    constraint fk_descarteCliente_cpf
		foreign key(fk_cliente_cpf) references cliente(cpf),
	constraint fk_descartePontoColeta_cnpj
		foreign key(fk_pontoColeta_cnpj) references ponto_coleta(cnpj)
);