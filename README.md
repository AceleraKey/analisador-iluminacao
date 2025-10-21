# 🏗️ Analisador Inteligente de Plantas de Iluminação

Sistema web completo para análise automatizada de plantas de iluminação arquitetônica usando IA, OCR e processamento de imagens. Identifica automaticamente ambientes, circuitos e interruptores, gerando quantitativos precisos.

## 🎯 Funcionalidades

- **Upload de Plantas**: Suporte a PNG, JPG e PDF (até 10MB)
- **Processamento Inteligente**: Pré-processamento com OpenCV para melhorar qualidade
- **OCR Avançado**: Extração de texto com Tesseract (português e inglês)
- **Identificação Automática**:
  - Ambientes (Sala, Quarto, Cozinha, etc.)
  - Circuitos de iluminação (A1, B2, C3, etc.)
  - Interruptores
- **Visualização Interativa**: Dashboard com resultados detalhados
- **Exportação**: JSON estruturado com todos os dados
- **Autenticação**: Sistema completo de login via Manus OAuth

## 🚀 Stack Tecnológico

### Frontend
- React 19 + TypeScript
- Tailwind CSS 4
- tRPC 11 (type-safe API)
- shadcn/ui (componentes)
- Zustand (state management)

### Backend
- Node.js + Express 4
- tRPC para APIs type-safe
- MySQL/TiDB (banco de dados)
- Drizzle ORM

### Processamento
- Python 3.11
- OpenCV (processamento de imagens)
- Tesseract OCR (extração de texto)
- Flask (API Python)

## 📦 Instalação

### Pré-requisitos

- Node.js 22+
- Python 3.11+
- MySQL/TiDB
- Tesseract OCR

### 1. Instalar Tesseract (Ubuntu/Debian)

```bash
sudo apt-get update
sudo apt-get install -y tesseract-ocr tesseract-ocr-por
```

### 2. Instalar Dependências Node.js

```bash
pnpm install
```

### 3. Instalar Dependências Python

```bash
cd python-services
pip3 install -r requirements.txt
```

### 4. Configurar Variáveis de Ambiente

As variáveis de ambiente são injetadas automaticamente pelo Manus. Para desenvolvimento local, configure:

```env
DATABASE_URL=mysql://user:password@host:port/database
JWT_SECRET=seu-secret-jwt
PYTHON_API_URL=http://localhost:5000
```

### 5. Aplicar Migrações do Banco de Dados

```bash
pnpm db:push
```

## 🎮 Como Usar

### Iniciar o Servidor Node.js

```bash
pnpm dev
```

O servidor estará disponível em `http://localhost:3000`

### Iniciar o Serviço Python (em outro terminal)

```bash
cd python-services
./start.sh
```

Ou manualmente:

```bash
cd python-services
python3 api.py
```

O serviço Python estará disponível em `http://localhost:5000`

## 📖 Fluxo de Uso

1. **Login**: Acesse o sistema e faça login com sua conta Manus
2. **Upload**: Arraste ou selecione uma planta de iluminação
3. **Processamento**: O sistema automaticamente:
   - Pré-processa a imagem (OpenCV)
   - Extrai texto (Tesseract OCR)
   - Identifica ambientes, circuitos e interruptores
4. **Visualização**: Veja os resultados no dashboard interativo
5. **Exportação**: Exporte os dados em formato JSON

## 🗂️ Estrutura do Projeto

```
analisador-iluminacao/
├── client/                    # Frontend React
│   ├── src/
│   │   ├── components/       # Componentes React
│   │   │   ├── UploadZone.tsx
│   │   │   └── AnalysisResults.tsx
│   │   ├── pages/            # Páginas
│   │   │   └── Dashboard.tsx
│   │   └── lib/              # Utilitários
│       └── trpc.ts
├── server/                    # Backend Node.js
│   ├── db.ts                 # Funções de banco de dados
│   ├── routers.ts            # Routers tRPC
│   ├── analysisRouter.ts     # Router de análises
│   ├── pythonService.ts      # Integração com Python
│   └── storage.ts            # Upload S3
├── python-services/           # Serviço Python
│   ├── api.py                # API Flask
│   ├── image_processor.py    # Processamento OpenCV
│   ├── ocr_service.py        # Serviço OCR
│   ├── requirements.txt      # Dependências Python
│   └── start.sh              # Script de inicialização
├── drizzle/                   # Migrations e Schema
│   └── schema.ts             # Schema do banco
└── README.md
```

## 🔧 Desenvolvimento

### Adicionar Nova Tabela

1. Edite `drizzle/schema.ts`
2. Execute `pnpm db:push`

### Adicionar Nova API

1. Crie ou edite um router em `server/`
2. Registre no `server/routers.ts`
3. Use no frontend via `trpc.nomeRouter.nomeProcedure.useQuery/useMutation()`

### Testar Processamento Python

```bash
cd python-services

# Testar processamento de imagem
python3 image_processor.py input.png output.png

# Testar OCR
python3 ocr_service.py input.png
```

## 📊 Banco de Dados

### Tabelas

- **users**: Usuários do sistema
- **analyses**: Análises de plantas
- **environments**: Ambientes identificados
- **circuits**: Circuitos detectados
- **switches**: Interruptores encontrados

## 🔐 Autenticação

O sistema usa Manus OAuth para autenticação. Todas as rotas de análise requerem autenticação.

## 🌐 Deploy

O projeto está configurado para deploy automático no Manus. Basta fazer push para o repositório Git.

## 🐛 Troubleshooting

### Erro: "Python API não está disponível"

Verifique se o serviço Python está rodando:

```bash
curl http://localhost:5000/health
```

### Erro: "Tesseract not found"

Instale o Tesseract:

```bash
sudo apt-get install tesseract-ocr tesseract-ocr-por
```

### Erro de Banco de Dados

Verifique a conexão e execute as migrações:

```bash
pnpm db:push
```

## 📝 API Python

### Endpoints

#### `GET /health`
Verifica se o serviço está ativo.

#### `POST /process-image`
Processa uma imagem completa (pré-processamento + OCR).

**Parâmetros:**
- `image`: Arquivo de imagem
- `block_size`: Tamanho do bloco para threshold (padrão: 11)
- `threshold_c`: Constante para threshold (padrão: 4)
- `remove_lines`: Remover linhas (padrão: true)
- `apply_deskew`: Corrigir rotação (padrão: true)

#### `POST /ocr-only`
Executa apenas OCR sem pré-processamento.

#### `POST /preprocess-only`
Executa apenas pré-processamento sem OCR.

## 🤝 Contribuindo

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto é privado e proprietário.

## 👥 Autores

Desenvolvido para análise automatizada de plantas de iluminação arquitetônica.

## 🙏 Agradecimentos

- OpenCV pela biblioteca de processamento de imagens
- Tesseract OCR pelo motor de OCR
- Manus pela plataforma de desenvolvimento

