#!/usr/bin/env python3
"""
Serviço de OCR usando Tesseract
Extrai texto de plantas de arquitetura processadas
"""

import pytesseract
import cv2
import numpy as np
from typing import List, Dict, Tuple, Optional
import json
import sys
import re


class OCRService:
    """Serviço de OCR para extrair texto de plantas"""
    
    def __init__(self, lang: str = 'por+eng'):
        """
        Inicializa o serviço de OCR
        
        Args:
            lang: Idiomas para OCR (por+eng para português e inglês)
        """
        self.lang = lang
        self.config = '--oem 1 --psm 6'  # LSTM OCR Engine, Uniform block of text
    
    def extract_text(self, image: np.ndarray) -> str:
        """
        Extrai texto simples da imagem
        
        Args:
            image: Imagem processada
        
        Returns:
            Texto extraído
        """
        try:
            text = pytesseract.image_to_string(image, lang=self.lang, config=self.config)
            return text.strip()
        except Exception as e:
            print(f"Erro ao extrair texto: {e}", file=sys.stderr)
            return ""
    
    def extract_data(self, image: np.ndarray) -> Dict:
        """
        Extrai dados estruturados da imagem incluindo coordenadas
        
        Args:
            image: Imagem processada
        
        Returns:
            Dicionário com dados extraídos
        """
        try:
            data = pytesseract.image_to_data(image, lang=self.lang, config=self.config, output_type=pytesseract.Output.DICT)
            return data
        except Exception as e:
            print(f"Erro ao extrair dados: {e}", file=sys.stderr)
            return {}
    
    def extract_boxes(self, image: np.ndarray) -> List[Dict]:
        """
        Extrai texto com bounding boxes
        
        Args:
            image: Imagem processada
        
        Returns:
            Lista de dicionários com texto e coordenadas
        """
        data = self.extract_data(image)
        
        if not data:
            return []
        
        boxes = []
        n_boxes = len(data['text'])
        
        for i in range(n_boxes):
            # Filtra entradas vazias ou com baixa confiança
            if int(data['conf'][i]) > 30 and data['text'][i].strip():
                box = {
                    'text': data['text'][i],
                    'confidence': int(data['conf'][i]),
                    'x': int(data['left'][i]),
                    'y': int(data['top'][i]),
                    'width': int(data['width'][i]),
                    'height': int(data['height'][i]),
                    'block_num': int(data['block_num'][i]),
                    'line_num': int(data['line_num'][i]),
                    'word_num': int(data['word_num'][i])
                }
                boxes.append(box)
        
        return boxes
    
    def identify_environments(self, boxes: List[Dict]) -> List[Dict]:
        """
        Identifica nomes de ambientes nas caixas de texto
        
        Args:
            boxes: Lista de caixas de texto
        
        Returns:
            Lista de ambientes identificados
        """
        # Palavras-chave comuns em ambientes
        environment_keywords = [
            'sala', 'quarto', 'cozinha', 'banheiro', 'wc', 'lavabo',
            'suite', 'closet', 'varanda', 'area', 'garagem', 'hall',
            'corredor', 'escritorio', 'despensa', 'lavanderia',
            'dormitorio', 'estar', 'jantar', 'servico', 'copa'
        ]
        
        environments = []
        
        for box in boxes:
            text_lower = box['text'].lower()
            
            # Verifica se contém palavra-chave de ambiente
            for keyword in environment_keywords:
                if keyword in text_lower:
                    env = {
                        'name': box['text'],
                        'x': box['x'],
                        'y': box['y'],
                        'width': box['width'],
                        'height': box['height'],
                        'confidence': box['confidence']
                    }
                    environments.append(env)
                    break
        
        return environments
    
    def identify_circuits(self, boxes: List[Dict]) -> List[Dict]:
        """
        Identifica códigos de circuitos (ex: A1, B2, C3)
        
        Args:
            boxes: Lista de caixas de texto
        
        Returns:
            Lista de circuitos identificados
        """
        # Padrão para circuitos: letra seguida de número
        circuit_pattern = re.compile(r'^[A-Z]\d+$', re.IGNORECASE)
        
        circuits = []
        
        for box in boxes:
            text = box['text'].strip()
            
            # Verifica se corresponde ao padrão de circuito
            if circuit_pattern.match(text):
                circuit = {
                    'code': text.upper(),
                    'x': box['x'],
                    'y': box['y'],
                    'width': box['width'],
                    'height': box['height'],
                    'confidence': box['confidence']
                }
                circuits.append(circuit)
        
        return circuits
    
    def identify_switches(self, boxes: List[Dict]) -> List[Dict]:
        """
        Identifica interruptores
        
        Args:
            boxes: Lista de caixas de texto
        
        Returns:
            Lista de interruptores identificados
        """
        # Palavras-chave para interruptores
        switch_keywords = ['int', 'interruptor', 's1', 's2', 's3']
        
        switches = []
        
        for box in boxes:
            text_lower = box['text'].lower()
            
            # Verifica se contém palavra-chave de interruptor
            for keyword in switch_keywords:
                if keyword in text_lower:
                    switch = {
                        'code': box['text'],
                        'x': box['x'],
                        'y': box['y'],
                        'width': box['width'],
                        'height': box['height'],
                        'confidence': box['confidence']
                    }
                    switches.append(switch)
                    break
        
        return switches
    
    def analyze_image(self, image: np.ndarray) -> Dict:
        """
        Análise completa da imagem
        
        Args:
            image: Imagem processada
        
        Returns:
            Dicionário com análise completa
        """
        # Extrai todas as caixas de texto
        boxes = self.extract_boxes(image)
        
        # Identifica elementos
        environments = self.identify_environments(boxes)
        circuits = self.identify_circuits(boxes)
        switches = self.identify_switches(boxes)
        
        # Texto completo
        full_text = self.extract_text(image)
        
        result = {
            'full_text': full_text,
            'total_boxes': len(boxes),
            'environments': environments,
            'circuits': circuits,
            'switches': switches,
            'all_boxes': boxes
        }
        
        return result
    
    def draw_boxes_on_image(self, image: np.ndarray, boxes: List[Dict], 
                           color: Tuple[int, int, int] = (0, 255, 0)) -> np.ndarray:
        """
        Desenha caixas de texto na imagem para visualização
        
        Args:
            image: Imagem original
            boxes: Lista de caixas
            color: Cor das caixas (BGR)
        
        Returns:
            Imagem com caixas desenhadas
        """
        result_image = image.copy()
        
        # Se a imagem for em escala de cinza, converte para BGR
        if len(result_image.shape) == 2:
            result_image = cv2.cvtColor(result_image, cv2.COLOR_GRAY2BGR)
        
        for box in boxes:
            x, y, w, h = box['x'], box['y'], box['width'], box['height']
            cv2.rectangle(result_image, (x, y), (x + w, y + h), color, 2)
            
            # Adiciona o texto acima da caixa
            text = box['text'][:20]  # Limita o tamanho do texto
            cv2.putText(result_image, text, (x, y - 5), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 1)
        
        return result_image


def main():
    """Função principal para teste"""
    if len(sys.argv) < 2:
        print("Uso: python ocr_service.py <caminho_imagem>")
        sys.exit(1)
    
    image_path = sys.argv[1]
    
    # Carrega a imagem
    image = cv2.imread(image_path)
    if image is None:
        print(f"Erro: Não foi possível carregar a imagem '{image_path}'")
        sys.exit(1)
    
    # Cria o serviço de OCR
    ocr = OCRService()
    
    print("Analisando imagem...")
    result = ocr.analyze_image(image)
    
    # Exibe resultados
    print(f"\nTotal de caixas de texto detectadas: {result['total_boxes']}")
    print(f"Ambientes identificados: {len(result['environments'])}")
    print(f"Circuitos identificados: {len(result['circuits'])}")
    print(f"Interruptores identificados: {len(result['switches'])}")
    
    print("\n=== Ambientes ===")
    for env in result['environments']:
        print(f"  - {env['name']} (confiança: {env['confidence']}%)")
    
    print("\n=== Circuitos ===")
    for circuit in result['circuits']:
        print(f"  - {circuit['code']} (confiança: {circuit['confidence']}%)")
    
    print("\n=== Interruptores ===")
    for switch in result['switches']:
        print(f"  - {switch['code']} (confiança: {switch['confidence']}%)")
    
    # Salva resultado em JSON
    output_json = image_path.replace('.png', '_analysis.json').replace('.jpg', '_analysis.json')
    with open(output_json, 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    
    print(f"\nResultado salvo em: {output_json}")


if __name__ == "__main__":
    main()

