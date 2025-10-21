#!/bin/bash

# Script para iniciar o serviço Python de processamento de imagens

echo "🚀 Iniciando serviço Python de processamento de imagens..."

# Define a porta (padrão 5000)
PORT=${PORT:-5000}

# Verifica se o Tesseract está instalado
if ! command -v tesseract &> /dev/null; then
    echo "⚠️  Tesseract não encontrado. Instalando..."
    sudo apt-get update
    sudo apt-get install -y tesseract-ocr tesseract-ocr-por
fi

# Verifica se as dependências Python estão instaladas
if ! python3 -c "import cv2" &> /dev/null; then
    echo "⚠️  Dependências Python não encontradas. Instalando..."
    pip3 install -r requirements.txt
fi

# Inicia o servidor Flask
echo "✅ Iniciando servidor na porta $PORT..."
export FLASK_APP=api.py
export FLASK_ENV=development
python3 api.py

