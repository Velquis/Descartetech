# DescarteTech ♻️

<p align="center">
  <strong>Descarte eletrônico de forma simples, consciente e acessível.</strong>
</p>

<p align="center">
  Uma plataforma que conecta pessoas, pontos de coleta e cooperativas para facilitar o descarte correto de resíduos eletrônicos e incentivar práticas mais sustentáveis.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-em%20desenvolvimento-2E8B57?style=for-the-badge" alt="Status: em desenvolvimento" />
  <img src="https://img.shields.io/badge/mobile-React%20Native-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React Native" />
  <img src="https://img.shields.io/badge/backend-Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/database-MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL" />
</p>

---

## 🌱 Sobre o projeto

O descarte inadequado de equipamentos eletrônicos pode causar impactos ambientais e dificultar o reaproveitamento de materiais que ainda possuem valor. Ao mesmo tempo, nem sempre é fácil encontrar locais apropriados para realizar esse descarte.

O **DescarteTech** surge como uma proposta para aproximar a população de uma rede de destinação adequada de resíduos eletrônicos. Por meio de uma aplicação mobile, a plataforma busca tornar esse processo mais organizado: o usuário pode consultar pontos de coleta, registrar solicitações de descarte e acompanhar informações relacionadas à sua participação.

A solução também considera a atuação dos pontos de coleta e das cooperativas, promovendo uma conexão entre quem deseja descartar, quem recebe os materiais e quem realiza sua retirada.

## 🎯 Objetivos

- Facilitar o acesso a informações sobre locais de descarte de eletrônicos.
- Incentivar o descarte responsável e a conscientização ambiental.
- Organizar solicitações e registros de descarte.
- Aproximar usuários, pontos de coleta e cooperativas.
- Apoiar o acompanhamento da capacidade dos pontos e da retirada dos materiais.

## ✨ Proposta de funcionalidades

A estrutura do projeto contempla diferentes perfis e operações:

| Área | Proposta |
|---|---|
| **Usuários** | Cadastro, autenticação e gerenciamento de perfil. |
| **Pontos de coleta** | Cadastro de unidades, localização, materiais aceitos e capacidade disponível. |
| **Mapa** | Consulta e visualização de pontos de coleta. |
| **Solicitações de descarte** | Registro de itens, peso estimado e validação por código. |
| **Histórico** | Registro dos descartes realizados. |
| **Cupons e ofertas** | Organização de benefícios associados aos pontos de coleta. |
| **Cooperativas** | Apoio à organização e ao agendamento de retiradas de materiais. |

> As funcionalidades estão em desenvolvimento e podem evoluir durante a implementação e os testes do projeto.

## 🧩 Como o projeto está organizado

O repositório está dividido em três partes principais:

- **`frontend/`** — aplicação mobile e suas telas.
- **`backend/`** — API responsável pelas regras de negócio, autenticação e comunicação com o banco de dados.
- **`database/`** — estrutura SQL utilizada pelo projeto.

## 🛠️ Tecnologias

| Camada | Tecnologias |
|---|---|
| Aplicação mobile | React Native, Expo e TypeScript |
| API | Node.js, Express e TypeScript |
| Banco de dados | MySQL |
| Comunicação com a API | Axios |
| Autenticação e segurança | JWT e bcrypt |
| Acesso ao banco | mysql2 |

## ⚙️ Executando o projeto

### Pré-requisitos

- Node.js e npm instalados.
- MySQL instalado ou disponível por meio de uma ferramenta como XAMPP.
- Expo Go ou ambiente de execução compatível com o Expo.

### 1. Banco de dados

1. Inicie o serviço MySQL.
2. Abra o phpMyAdmin ou outro cliente MySQL.
3. Importe o arquivo `database/descartetech.sql`.
4. Configure as credenciais de acesso ao banco no ambiente do backend.

### 2. Backend

No terminal, acesse a pasta do backend:

```bash
cd backend
npm install
```

Configure as variáveis de ambiente necessárias para a conexão com o banco e para os serviços utilizados pela API. Não compartilhe arquivos com credenciais ou segredos.

Inicie o servidor em desenvolvimento:

```bash
npm run dev
```

### 3. Frontend

Em outro terminal, acesse a pasta do frontend:

```bash
cd frontend
npm install
```

Configure a URL da API de acordo com o ambiente em que o aplicativo será executado. Em dispositivos físicos, utilize o endereço IP local da máquina que está executando o backend, em vez de `localhost`.

Inicie o Expo:

```bash
npm start
```

A partir do terminal do Expo, escolha a plataforma desejada para executar a aplicação.

## 📁 Estrutura resumida

```text
Descartetech/
├── backend/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middlewares/
│       ├── routes/
│       └── server.ts
├── database/
│   └── descartetech.sql
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── data/
│   │   ├── hooks/
│   │   ├── screens/
│   │   ├── services/
│   │   └── utils/
│   └── App.tsx
├── README.md
└── REGRAS.md
```

## 🌍 Impacto esperado

O DescarteTech pretende contribuir para uma relação mais consciente com o lixo eletrônico, facilitando o acesso aos pontos de coleta e incentivando a participação da comunidade. A proposta é unir tecnologia e responsabilidade ambiental para tornar o descarte correto mais prático e acessível.

## 🚧 Status do desenvolvimento

O projeto está em desenvolvimento. A aplicação, a API e a estrutura do banco de dados estão sendo integradas e testadas continuamente.

---

<p align="center">
  Desenvolvido com foco em tecnologia, sustentabilidade e impacto positivo. ♻️
</p>
