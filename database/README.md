# Integração local — DescarteTech

## Banco de dados

1. Inicie o MySQL pelo XAMPP.
2. O banco esperado é `descartetech`.
3. Execute `database/001_expand_password_columns.sql` para comportar os hashes bcrypt.
4. Execute `database/002_add_street_to_account_tables.sql` para adicionar a rua e ampliar o número do endereço. A migração não apaga registros; os novos campos começam como NULL para contas antigas.
5. Execute `database/003_operational_features.sql` para criar as tabelas operacionais do frontend novo. Ela adiciona estruturas de apoio para ecopontos, materiais, coordenadas, QR Codes, descartes, cupons e alertas, sem apagar as tabelas ou registros existentes.

As migrações são incrementais. Não importe novamente o dump original sobre um banco que já contém dados, pois o dump contém instruções de remoção e recriação de tabelas. Faça um backup antes de executar qualquer migração.

## Backend

Dentro de `descartetech_backend`:

1. Copie `.env.example` para `.env`.
2. Confira host, porta, usuário e senha do MySQL.
3. Troque `JWT_SECRET` por uma chave longa e aleatória.
4. Execute `npm install` e depois `npm run dev`.

O servidor só inicia depois de confirmar a conexão com o banco. A API fica em `http://localhost:3000`.

## Frontend novo

Dentro de `front (novo)/descartech`:

1. Copie `.env.example` para `.env`.
2. No computador que executa o backend, mantenha `EXPO_PUBLIC_API_URL=http://localhost:3000/api`.
3. Em um celular físico, use o IPv4 local do computador no lugar de `localhost`.
4. Execute `npm install` e `npx expo start --clear`.

O frontend anterior permanece na pasta `descartech`.

## Autenticação e perfil

O cadastro e login usam as tabelas existentes:
- `client` → `cliente`
- `coop` → `cooperativa`
- `partner` → `ponto_coleta`

Novos cadastros exigem telefone, endereço completo e, para cooperativa/parceiro, CNPJ. Os campos de endereço existentes são reutilizados; a coluna `rua` é adicionada pela migração 002. Registros antigos não são removidos nem preenchidos automaticamente.

A edição de perfil usa `GET /api/me` e `PATCH /api/me`. O upload de foto continua disponível para contas cliente.

## Integração operacional

O frontend novo contém telas de mapa, carteira, QR Code, gestão de ecoponto e coleta. A integração dessas telas requer endpoints persistentes e ajustes de contrato entre frontend e backend. As tabelas operacionais adicionais estão sendo preparadas na migração 003; os dados antigos não serão substituídos por dados fictícios.
