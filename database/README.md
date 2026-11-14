# Integração local — DescarteTech

## Banco de dados

1. Inicie o MySQL pelo XAMPP.
2. Importe o arquivo SQL do projeto no phpMyAdmin. O banco esperado é `descartetech`.
3. Execute `database/001_expand_password_columns.sql` no phpMyAdmin. O backend usa bcrypt e os hashes precisam de mais de 20 caracteres.

## Backend

Dentro de `descartetech_backend`:

1. Copie `.env.example` para `.env`.
2. Confira host, porta, usuário e senha do MySQL.
3. Troque `JWT_SECRET` por uma chave longa e aleatória.
4. Execute `npm install` e depois `npm run dev`.

O servidor só inicia depois de confirmar a conexão com o banco. A API fica em `http://localhost:3000`.

## Frontend

Dentro de `descartech`:

1. Copie `.env.example` para `.env`.
2. Para executar no navegador do mesmo computador, mantenha `EXPO_PUBLIC_API_URL=http://localhost:3000/api`.
3. Execute o projeto Expo novamente para carregar a variável de ambiente.

Em celular físico, use o IPv4 local do computador no lugar de `localhost` e mantenha computador e celular na mesma rede.

## Login

O endpoint `POST /api/auth/login` consulta:
- `client` → tabela `cliente`
- `coop` → tabela `cooperativa`
- `partner` → tabela `ponto_coleta`

O login compara a senha com um hash bcrypt armazenado na coluna `senha`. Como o banco foi informado como vazio, nenhum login poderá ser bem-sucedido até existir um usuário cadastrado com senha em bcrypt.

## Limitação atual

O endpoint de cadastro responde temporariamente com HTTP 501. O formulário atual do aplicativo não coleta todos os campos obrigatórios das tabelas do SQL; não seria correto gravar cadastros incompletos ou inventar valores para CPF, endereço, telefone, capacidade e horários. A próxima etapa é adequar os formulários por perfil e implementar os INSERTs correspondentes.
