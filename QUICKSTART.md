# 🚀 Guia de Início Rápido

## Visão Geral

Este sistema analisa automaticamente plantas de iluminação arquitetônica, identificando ambientes, circuitos e interruptores usando IA e OCR.

## Pré-requisitos

- Node.js 22+
- Python 3.11+
- Tesseract OCR
- MySQL/TiDB (fornecido pelo Manus)

## Instalação Rápida

### 1. Clone o Repositório

```bash
git clone https://github.com/AceleraKey/analisador-iluminacao.git
cd analisador-iluminacao
```

### 2. Instale o Tesseract

**Ubuntu/Debian:**
```bash
sudo apt-get update
sudo apt-get install -y tesseract-ocr tesseract-ocr-por
```

**macOS:**
```bash
brew install tesseract tesseract-lang
```

**Windows:**
Baixe o instalador em: https://github.com/UB-Mannheim/tesseract/wiki

### 3. Instale as Dependências

**Node.js:**
```bash
pnpm install
```

**Python:**
```bash
cd python-services
pip3 install -r requirements.txt
cd ..
```

### 4. Configure o Banco de Dados

```bash
pnpm db:push
```

### 5. Inicie os Serviços

**Terminal 1 - Backend Node.js:**
```bash
pnpm dev
```

**Terminal 2 - Serviço Python:**
```bash
cd python-services
./start.sh
```

## Acesso

Abra seu navegador em: **http://localhost:3000**

## Uso Básico

1. **Login**: Faça login com sua conta Manus
2. **Upload**: Arraste uma planta de iluminação (PNG, JPG ou PDF)
3. **Aguarde**: O processamento leva alguns segundos
4. **Visualize**: Veja os resultados no dashboard
5. **Exporte**: Baixe os dados em JSON

## Arquitetura

```
┌─────────────────┐
│   Frontend      │  React + TypeScript
│   (Port 3000)   │  Tailwind CSS + shadcn/ui
└────────┬────────┘
         │
         │ tRPC (type-safe)
         │
┌────────▼────────┐
│   Backend       │  Node.js + Express
│   (Port 3000)   │  tRPC + Drizzle ORM
└────────┬────────┘
         │
         ├──────────┐
         │          │
┌────────▼────┐  ┌─▼──────────────┐
│   MySQL     │  │  Python API    │
│  Database   │  │  (Port 5000)   │
└─────────────┘  │  OpenCV + OCR  │
                 └────────────────┘
```

## Estrutura de Diretórios

```
analisador-iluminacao/
├── client/              # Frontend React
│   ├── src/
│   │   ├── components/  # Componentes UI
│   │   ├── pages/       # Páginas
│   │   └── lib/         # Utilitários
├── server/              # Backend Node.js
│   ├── db.ts           # Queries do banco
│   ├── routers.ts      # APIs tRPC
│   └── pythonService.ts # Integração Python
├── python-services/     # Processamento de imagens
│   ├── api.py          # API Flask
│   ├── image_processor.py # OpenCV
│   └── ocr_service.py  # Tesseract
└── drizzle/            # Schema do banco
```

## Variáveis de Ambiente

As variáveis são injetadas automaticamente pelo Manus:

- `DATABASE_URL`: Conexão MySQL
- `JWT_SECRET`: Secret para JWT
- `PYTHON_API_URL`: URL da API Python (padrão: http://localhost:5000)

## Troubleshooting

### Python API não responde

```bash
# Verifique se está rodando
curl http://localhost:5000/health

# Reinicie o serviço
cd python-services
./start.sh
```

### Erro de banco de dados

```bash
# Reaplique as migrações
pnpm db:push
```

### Tesseract não encontrado

```bash
# Verifique a instalação
tesseract --version

# Reinstale se necessário
sudo apt-get install tesseract-ocr tesseract-ocr-por
```

## Próximos Passos

1. Teste com uma planta de exemplo
2. Explore a API tRPC em `server/routers.ts`
3. Customize o processamento em `python-services/image_processor.py`
4. Ajuste a UI em `client/src/components/`

## Suporte

- **Repositório**: https://github.com/AceleraKey/analisador-iluminacao
- **Issues**: https://github.com/AceleraKey/analisador-iluminacao/issues
- **Documentação**: Veja README.md completo

## Licença

Proprietário - AceleraKey

