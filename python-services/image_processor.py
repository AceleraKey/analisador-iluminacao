#!/usr/bin/env python3
"""
Serviço de processamento de imagens para plantas de arquitetura
Utiliza OpenCV para pré-processar imagens antes do OCR
"""

import cv2
import numpy as np
from typing import Tuple, Optional
import sys
import base64


class ImageProcessor:
    """Processa imagens de plantas arquitetônicas para melhorar OCR"""
    
    def __init__(self):
        self.processed_image = None
        self.original_image = None
    
    def load_image(self, image_path: str) -> bool:
        """Carrega uma imagem do disco"""
        try:
            self.original_image = cv2.imread(image_path)
            if self.original_image is None:
                print(f"Erro: Não foi possível carregar a imagem em '{image_path}'", file=sys.stderr)
                return False
            return True
        except Exception as e:
            print(f"Erro ao carregar imagem: {e}", file=sys.stderr)
            return False
    
    def load_from_bytes(self, image_bytes: bytes) -> bool:
        """Carrega uma imagem de bytes"""
        try:
            nparr = np.frombuffer(image_bytes, np.uint8)
            self.original_image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            if self.original_image is None:
                print("Erro: Não foi possível decodificar a imagem", file=sys.stderr)
                return False
            return True
        except Exception as e:
            print(f"Erro ao carregar imagem de bytes: {e}", file=sys.stderr)
            return False
    
    def to_grayscale(self) -> np.ndarray:
        """Converte a imagem para escala de cinza"""
        if self.original_image is None:
            raise ValueError("Nenhuma imagem carregada")
        
        gray = cv2.cvtColor(self.original_image, cv2.COLOR_BGR2GRAY)
        return gray
    
    def apply_adaptive_threshold(self, gray_image: np.ndarray, 
                                 block_size: int = 11, 
                                 c: int = 4) -> np.ndarray:
        """
        Aplica threshold adaptativo para binarização
        
        Args:
            gray_image: Imagem em escala de cinza
            block_size: Tamanho do bloco para calcular o limiar (deve ser ímpar)
            c: Constante subtraída da média
        
        Returns:
            Imagem binarizada
        """
        binary = cv2.adaptiveThreshold(
            gray_image,
            255,
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY_INV,
            block_size,
            c
        )
        return binary
    
    def remove_lines(self, binary_image: np.ndarray, 
                    horizontal_kernel_size: int = 40,
                    vertical_kernel_size: int = 40) -> np.ndarray:
        """
        Remove linhas horizontais e verticais da planta
        
        Args:
            binary_image: Imagem binarizada
            horizontal_kernel_size: Tamanho do kernel para detectar linhas horizontais
            vertical_kernel_size: Tamanho do kernel para detectar linhas verticais
        
        Returns:
            Imagem sem linhas
        """
        image_without_lines = binary_image.copy()
        
        # Remove linhas horizontais
        kernel_horizontal = cv2.getStructuringElement(cv2.MORPH_RECT, (horizontal_kernel_size, 1))
        horizontal_lines = cv2.morphologyEx(binary_image, cv2.MORPH_OPEN, kernel_horizontal, iterations=2)
        image_without_lines = cv2.subtract(image_without_lines, horizontal_lines)
        
        # Remove linhas verticais
        kernel_vertical = cv2.getStructuringElement(cv2.MORPH_RECT, (1, vertical_kernel_size))
        vertical_lines = cv2.morphologyEx(binary_image, cv2.MORPH_OPEN, kernel_vertical, iterations=2)
        image_without_lines = cv2.subtract(image_without_lines, vertical_lines)
        
        return image_without_lines
    
    def dilate_text(self, image: np.ndarray, kernel_size: Tuple[int, int] = (2, 2)) -> np.ndarray:
        """
        Dilata o texto para torná-lo mais legível
        
        Args:
            image: Imagem processada
            kernel_size: Tamanho do kernel de dilatação
        
        Returns:
            Imagem com texto dilatado
        """
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, kernel_size)
        dilated = cv2.dilate(image, kernel, iterations=1)
        return dilated
    
    def denoise(self, image: np.ndarray) -> np.ndarray:
        """Remove ruído da imagem"""
        return cv2.fastNlMeansDenoising(image, None, 10, 7, 21)
    
    def deskew(self, image: np.ndarray) -> np.ndarray:
        """
        Corrige a rotação da imagem
        
        Args:
            image: Imagem a ser corrigida
        
        Returns:
            Imagem rotacionada
        """
        # Detecta bordas
        edges = cv2.Canny(image, 50, 150, apertureSize=3)
        
        # Detecta linhas usando Hough Transform
        lines = cv2.HoughLines(edges, 1, np.pi / 180, 200)
        
        if lines is None:
            return image
        
        # Calcula o ângulo médio das linhas
        angles = []
        for line in lines[:10]:  # Usa apenas as 10 primeiras linhas
            rho, theta = line[0]
            angle = theta * 180 / np.pi
            # Normaliza para -45 a 45 graus
            if angle > 45:
                angle = angle - 90
            angles.append(angle)
        
        if not angles:
            return image
        
        median_angle = np.median(angles)
        
        # Se o ângulo for muito pequeno, não rotaciona
        if abs(median_angle) < 0.5:
            return image
        
        # Rotaciona a imagem
        (h, w) = image.shape[:2]
        center = (w // 2, h // 2)
        M = cv2.getRotationMatrix2D(center, median_angle, 1.0)
        rotated = cv2.warpAffine(image, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        
        return rotated
    
    def increase_contrast(self, image: np.ndarray, alpha: float = 1.5, beta: int = 0) -> np.ndarray:
        """
        Aumenta o contraste da imagem
        
        Args:
            image: Imagem de entrada
            alpha: Fator de contraste (1.0-3.0)
            beta: Brilho adicional
        
        Returns:
            Imagem com contraste ajustado
        """
        return cv2.convertScaleAbs(image, alpha=alpha, beta=beta)
    
    def process_full_pipeline(self, 
                             block_size: int = 11,
                             threshold_c: int = 4,
                             remove_lines_flag: bool = True,
                             horizontal_kernel: int = 40,
                             vertical_kernel: int = 40,
                             apply_deskew: bool = True) -> np.ndarray:
        """
        Executa o pipeline completo de processamento
        
        Args:
            block_size: Tamanho do bloco para threshold adaptativo
            threshold_c: Constante para threshold
            remove_lines_flag: Se deve remover linhas
            horizontal_kernel: Tamanho do kernel horizontal
            vertical_kernel: Tamanho do kernel vertical
            apply_deskew: Se deve corrigir rotação
        
        Returns:
            Imagem processada
        """
        if self.original_image is None:
            raise ValueError("Nenhuma imagem carregada")
        
        # 1. Converter para escala de cinza
        gray = self.to_grayscale()
        
        # 2. Aplicar deskew se solicitado
        if apply_deskew:
            gray = self.deskew(gray)
        
        # 3. Aumentar contraste
        gray = self.increase_contrast(gray, alpha=1.3)
        
        # 4. Aplicar threshold adaptativo
        binary = self.apply_adaptive_threshold(gray, block_size, threshold_c)
        
        # 5. Remover linhas se solicitado
        if remove_lines_flag:
            binary = self.remove_lines(binary, horizontal_kernel, vertical_kernel)
        
        # 6. Dilatar texto
        processed = self.dilate_text(binary)
        
        # 7. Remover ruído
        processed = self.denoise(processed)
        
        self.processed_image = processed
        return processed
    
    def save_image(self, output_path: str, image: Optional[np.ndarray] = None) -> bool:
        """
        Salva a imagem processada
        
        Args:
            output_path: Caminho de saída
            image: Imagem a ser salva (usa processed_image se None)
        
        Returns:
            True se salvou com sucesso
        """
        if image is None:
            image = self.processed_image
        
        if image is None:
            print("Erro: Nenhuma imagem para salvar", file=sys.stderr)
            return False
        
        try:
            cv2.imwrite(output_path, image)
            return True
        except Exception as e:
            print(f"Erro ao salvar imagem: {e}", file=sys.stderr)
            return False
    
    def to_base64(self, image: Optional[np.ndarray] = None) -> str:
        """
        Converte a imagem para base64
        
        Args:
            image: Imagem a ser convertida (usa processed_image se None)
        
        Returns:
            String base64 da imagem
        """
        if image is None:
            image = self.processed_image
        
        if image is None:
            raise ValueError("Nenhuma imagem para converter")
        
        _, buffer = cv2.imencode('.png', image)
        return base64.b64encode(buffer).decode('utf-8')


def main():
    """Função principal para teste"""
    if len(sys.argv) < 3:
        print("Uso: python image_processor.py <caminho_entrada> <caminho_saida>")
        sys.exit(1)
    
    input_path = sys.argv[1]
    output_path = sys.argv[2]
    
    processor = ImageProcessor()
    
    if not processor.load_image(input_path):
        sys.exit(1)
    
    print("Processando imagem...")
    processor.process_full_pipeline()
    
    if processor.save_image(output_path):
        print(f"Imagem processada salva em: {output_path}")
    else:
        sys.exit(1)


if __name__ == "__main__":
    main()

