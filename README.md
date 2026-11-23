# DescarteTech

Aplicativo de descarte eletrônico, com frontend mobile, API backend e scripts de banco de dados.

## Estrutura

- `frontend/`: aplicativo Expo / React Native.
- `backend/`: API Node.js / Express / TypeScript.
- `database/`: scripts SQL e migrações.

## Executar localmente

### Backend
```bash
cd backend
npm install
npm run dev
```

Configure o arquivo `.env` local conforme as variáveis necessárias para conexão com MySQL e autenticação.

### Frontend
```bash
cd frontend
npm install
npx expo start --clear
```

Configure `EXPO_PUBLIC_API_URL` no ambiente do Expo. Em celular físico, use o endereço IP local do computador que executa o backend, seguido de `:3000/api`.

Consulte `database/README.md` para preparar o banco de dados.
