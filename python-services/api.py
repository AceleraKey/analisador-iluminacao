#!/usr/bin/env python3
"""
API Flask para processamento de imagens e OCR
Integra com o backend Node.js
"""

from flask import Flask, request, jsonify
from werkzeug.utils import secure_filename
import os
import tempfile
import cv2
import numpy as np
from image_processor import ImageProcessor
from ocr_service import OCRService
import traceback

app = Flask(__name__)

# Configurações
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'pdf'}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

def allowed_file(filename):
    """Verifica se o arquivo tem extensão permitida"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route('/health', methods=['GET'])
def health():
    """Endpoint de health check"""
    return jsonify({'status': 'ok', 'service': 'image-processing-api'}), 200


@app.route('/process-image', methods=['POST'])
def process_image():
    """
    Processa uma imagem: pré-processamento + OCR
    
    Espera um arquivo de imagem no campo 'image'
    
    Retorna:
        JSON com imagem processada (base64) e análise OCR
    """
    try:
        # Verifica se o arquivo foi enviado
        if 'image' not in request.files:
            return jsonify({'error': 'Nenhum arquivo enviado'}), 400
        
        file = request.files['image']
        
        if file.filename == '':
            return jsonify({'error': 'Nome de arquivo vazio'}), 400
        
        if not allowed_file(file.filename):
            return jsonify({'error': 'Tipo de arquivo não permitido'}), 400
        
        # Lê o arquivo em memória
        file_bytes = file.read()
        
        # Verifica tamanho
        if len(file_bytes) > MAX_FILE_SIZE:
            return jsonify({'error': 'Arquivo muito grande (máx 10MB)'}), 400
        
        # Converte para numpy array
        nparr = np.frombuffer(file_bytes, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image is None:
            return jsonify({'error': 'Não foi possível decodificar a imagem'}), 400
        
        # Parâmetros de processamento (podem vir do request)
        params = request.form.to_dict()
        block_size = int(params.get('block_size', 11))
        threshold_c = int(params.get('threshold_c', 4))
        remove_lines = params.get('remove_lines', 'true').lower() == 'true'
        apply_deskew = params.get('apply_deskew', 'true').lower() == 'true'
        
        # Processa a imagem
        processor = ImageProcessor()
        processor.original_image = image
        
        processed_image = processor.process_full_pipeline(
            block_size=block_size,
            threshold_c=threshold_c,
            remove_lines_flag=remove_lines,
            apply_deskew=apply_deskew
        )
        
        # Converte para base64
        processed_base64 = processor.to_base64(processed_image)
        
        # Executa OCR
        ocr = OCRService()
        ocr_result = ocr.analyze_image(processed_image)
        
        # Prepara resposta
        response = {
            'success': True,
            'processed_image': processed_base64,
            'ocr_result': {
                'full_text': ocr_result['full_text'],
                'total_boxes': ocr_result['total_boxes'],
                'environments': ocr_result['environments'],
                'circuits': ocr_result['circuits'],
                'switches': ocr_result['switches']
            },
            'stats': {
                'environments_count': len(ocr_result['environments']),
                'circuits_count': len(ocr_result['circuits']),
                'switches_count': len(ocr_result['switches'])
            }
        }
        
        return jsonify(response), 200
    
    except Exception as e:
        print(f"Erro no processamento: {e}")
        traceback.print_exc()
        return jsonify({
            'error': 'Erro ao processar imagem',
            'details': str(e)
        }), 500


@app.route('/ocr-only', methods=['POST'])
def ocr_only():
    """
    Executa apenas OCR sem pré-processamento
    
    Espera um arquivo de imagem no campo 'image'
    
    Retorna:
        JSON com análise OCR
    """
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'Nenhum arquivo enviado'}), 400
        
        file = request.files['image']
        
        if file.filename == '':
            return jsonify({'error': 'Nome de arquivo vazio'}), 400
        
        # Lê o arquivo
        file_bytes = file.read()
        nparr = np.frombuffer(file_bytes, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image is None:
            return jsonify({'error': 'Não foi possível decodificar a imagem'}), 400
        
        # Executa OCR
        ocr = OCRService()
        result = ocr.analyze_image(image)
        
        response = {
            'success': True,
            'ocr_result': {
                'full_text': result['full_text'],
                'environments': result['environments'],
                'circuits': result['circuits'],
                'switches': result['switches']
            },
            'stats': {
                'environments_count': len(result['environments']),
                'circuits_count': len(result['circuits']),
                'switches_count': len(result['switches'])
            }
        }
        
        return jsonify(response), 200
    
    except Exception as e:
        print(f"Erro no OCR: {e}")
        traceback.print_exc()
        return jsonify({
            'error': 'Erro ao executar OCR',
            'details': str(e)
        }), 500


@app.route('/preprocess-only', methods=['POST'])
def preprocess_only():
    """
    Executa apenas pré-processamento sem OCR
    
    Retorna:
        JSON com imagem processada em base64
    """
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'Nenhum arquivo enviado'}), 400
        
        file = request.files['image']
        
        if file.filename == '':
            return jsonify({'error': 'Nome de arquivo vazio'}), 400
        
        # Lê o arquivo
        file_bytes = file.read()
        nparr = np.frombuffer(file_bytes, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image is None:
            return jsonify({'error': 'Não foi possível decodificar a imagem'}), 400
        
        # Parâmetros
        params = request.form.to_dict()
        block_size = int(params.get('block_size', 11))
        threshold_c = int(params.get('threshold_c', 4))
        remove_lines = params.get('remove_lines', 'true').lower() == 'true'
        apply_deskew = params.get('apply_deskew', 'true').lower() == 'true'
        
        # Processa
        processor = ImageProcessor()
        processor.original_image = image
        
        processed_image = processor.process_full_pipeline(
            block_size=block_size,
            threshold_c=threshold_c,
            remove_lines_flag=remove_lines,
            apply_deskew=apply_deskew
        )
        
        # Converte para base64
        processed_base64 = processor.to_base64(processed_image)
        
        response = {
            'success': True,
            'processed_image': processed_base64
        }
        
        return jsonify(response), 200
    
    except Exception as e:
        print(f"Erro no pré-processamento: {e}")
        traceback.print_exc()
        return jsonify({
            'error': 'Erro ao pré-processar imagem',
            'details': str(e)
        }), 500


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)

