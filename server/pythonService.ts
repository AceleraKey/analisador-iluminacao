/**
 * Serviço de integração com a API Python de processamento de imagens
 */

import FormData from 'form-data';
import fetch from 'node-fetch';

const PYTHON_API_URL = process.env.PYTHON_API_URL || 'http://localhost:5000';

export interface ProcessImageResult {
  success: boolean;
  processed_image: string; // base64
  ocr_result: {
    full_text: string;
    total_boxes: number;
    environments: Array<{
      name: string;
      x: number;
      y: number;
      width: number;
      height: number;
      confidence: number;
    }>;
    circuits: Array<{
      code: string;
      x: number;
      y: number;
      width: number;
      height: number;
      confidence: number;
    }>;
    switches: Array<{
      code: string;
      x: number;
      y: number;
      width: number;
      height: number;
      confidence: number;
    }>;
  };
  stats: {
    environments_count: number;
    circuits_count: number;
    switches_count: number;
  };
}

export interface ProcessImageOptions {
  block_size?: number;
  threshold_c?: number;
  remove_lines?: boolean;
  apply_deskew?: boolean;
}

/**
 * Verifica se a API Python está disponível
 */
export async function checkPythonAPIHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${PYTHON_API_URL}/health`, {
      method: 'GET',
      timeout: 5000,
    });
    return response.ok;
  } catch (error) {
    console.error('Python API não está disponível:', error);
    return false;
  }
}

/**
 * Processa uma imagem: pré-processamento + OCR
 */
export async function processImage(
  imageBuffer: Buffer,
  filename: string,
  options: ProcessImageOptions = {}
): Promise<ProcessImageResult> {
  const formData = new FormData();
  formData.append('image', imageBuffer, filename);

  // Adiciona parâmetros opcionais
  if (options.block_size !== undefined) {
    formData.append('block_size', options.block_size.toString());
  }
  if (options.threshold_c !== undefined) {
    formData.append('threshold_c', options.threshold_c.toString());
  }
  if (options.remove_lines !== undefined) {
    formData.append('remove_lines', options.remove_lines.toString());
  }
  if (options.apply_deskew !== undefined) {
    formData.append('apply_deskew', options.apply_deskew.toString());
  }

  const response = await fetch(`${PYTHON_API_URL}/process-image`, {
    method: 'POST',
    body: formData,
    headers: formData.getHeaders(),
    timeout: 60000, // 60 segundos
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Erro ao processar imagem');
  }

  return await response.json();
}

/**
 * Executa apenas OCR sem pré-processamento
 */
export async function ocrOnly(
  imageBuffer: Buffer,
  filename: string
): Promise<Omit<ProcessImageResult, 'processed_image'>> {
  const formData = new FormData();
  formData.append('image', imageBuffer, filename);

  const response = await fetch(`${PYTHON_API_URL}/ocr-only`, {
    method: 'POST',
    body: formData,
    headers: formData.getHeaders(),
    timeout: 60000,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Erro ao executar OCR');
  }

  return await response.json();
}

/**
 * Executa apenas pré-processamento sem OCR
 */
export async function preprocessOnly(
  imageBuffer: Buffer,
  filename: string,
  options: ProcessImageOptions = {}
): Promise<{ success: boolean; processed_image: string }> {
  const formData = new FormData();
  formData.append('image', imageBuffer, filename);

  // Adiciona parâmetros
  if (options.block_size !== undefined) {
    formData.append('block_size', options.block_size.toString());
  }
  if (options.threshold_c !== undefined) {
    formData.append('threshold_c', options.threshold_c.toString());
  }
  if (options.remove_lines !== undefined) {
    formData.append('remove_lines', options.remove_lines.toString());
  }
  if (options.apply_deskew !== undefined) {
    formData.append('apply_deskew', options.apply_deskew.toString());
  }

  const response = await fetch(`${PYTHON_API_URL}/preprocess-only`, {
    method: 'POST',
    body: formData,
    headers: formData.getHeaders(),
    timeout: 60000,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Erro ao pré-processar imagem');
  }

  return await response.json();
}

