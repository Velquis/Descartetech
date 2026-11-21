create database descartetech;
use descartetech;

create table cliente(
	id int primary key,
    nome varchar(100) not null,
    email varchar(100) not null,
    telefone char(11) not null,
    senha char(8) not null,
    descarte_diario varchar(100),
    
    cidade varchar(100) not null,
    uf char(2) not null,
    bairro varchar(100) not null,
    numero varchar(5) not null,
    rua varchar (100) not null,
    complemento varchar(100),
    cep char(8) not null,
    
    foto_url varchar(500)
);

create table ponto_coleta(
	id int primary key,
	cnpj char(14) not null,
	nome varchar(100) not null,
	email varchar(100) not null,
    telefone char(11) not null,
    senha char(8) not null,
    capacidade_total float,
    capacidade_restante float,
    
    -- horário de funcionamento
    hora_abre time,
    hora_fecha time,
    dia_aberto date,
    
    
	cidade varchar(100) not null,
    uf char(2) not null,
    bairro varchar(100) not null,
    numero varchar(5) not null,
    rua varchar (100) not null,
    complemento varchar(100),
    cep char(8) not null,
    
    foto_url varchar(500)
);

create table cooperativa(
	id int primary key,
	cnpj char(14) not null,
	nome varchar(100) not null,
	email varchar(100) not null,
    senha varchar(20) not null,
    total_retirado float,
	
	cidade varchar(100) not null,
    uf char(2) not null,
    bairro varchar(100) not null,
    numero varchar(5) not null,
    rua varchar (100) not null,
    complemento varchar(100),
    cep char(8) not null,
    
    foto_url varchar(500)
);


create table cupom(
	id int auto_increment primary key,
	validade datetime not null,
    codigo varchar(10) not null unique,
    Status enum(
		'Validando', 'Válido', 'Inválido', 'Vencido'
    ) not null default 'Validando',
    
    fk_cliente_id int not null,
    fk_pontoColeta_id int not null,
    
    constraint fk_cupom_cliente
        foreign key (fk_cliente_id) references cliente(id),
    constraint fk_cupom_ponto
        foreign key (fk_pontoColeta_id) references ponto_coleta(id)
);

create table retirada_agenda(
	id int auto_increment primary key,
    data date not null,
    hora datetime not null,
    status enum(
		'Agendada', 'Confirmada', 'Concluída', 'Cancelada'
    ) not null default 'Agendada',
    
    fk_pontoColeta_id int not null,
    fk_cooperativa_id int not null,
    
    constraint fk_retiradaPontoColeta_id
		foreign key (fk_pontoColeta_id) references ponto_coleta(id),
	constraint fk_retiradaCooperativa_id
		foreign key (fk_cooperativa_id) references cooperativa(id)
);

create table descarte(
	id int auto_increment primary key,
    peso float not null,
	status enum(
		'Validando', 'Válido', 'Inválido'
    ) not null default 'Validando',
    
    fk_cliente_id int not null,
    fk_pontoColeta_id int not null,
    
    constraint fk_descarteCliente_id
		foreign key(fk_cliente_id) references cliente(id),
	constraint fk_descartePontoColeta_id
		foreign key(fk_pontoColeta_id) references ponto_coleta(id)
);