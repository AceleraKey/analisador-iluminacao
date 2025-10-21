/**
 * Router tRPC para análises de plantas de iluminação
 */

import { z } from 'zod';
import { protectedProcedure, router } from './_core/trpc';
import { 
  createAnalysis, 
  updateAnalysis, 
  getAnalysis, 
  getUserAnalyses,
  createEnvironment,
  createCircuit,
  createSwitch,
  getAnalysisEnvironments,
  getAnalysisCircuits,
  getAnalysisSwitches
} from './db';
import { processImage, checkPythonAPIHealth } from './pythonService';
import { storagePut, storageGet } from './storage';
import { nanoid } from 'nanoid';

export const analysisRouter = router({
  /**
   * Verifica se o serviço de processamento está disponível
   */
  checkService: protectedProcedure.query(async () => {
    const isHealthy = await checkPythonAPIHealth();
    return { available: isHealthy };
  }),

  /**
   * Lista todas as análises do usuário
   */
  list: protectedProcedure.query(async ({ ctx }) => {
    const analyses = await getUserAnalyses(ctx.user.id);
    return analyses;
  }),

  /**
   * Obtém uma análise específica com todos os detalhes
   */
  get: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      const analysis = await getAnalysis(input.id);
      
      if (!analysis) {
        throw new Error('Análise não encontrada');
      }
      
      // Verifica se o usuário tem permissão
      if (analysis.userId !== ctx.user.id) {
        throw new Error('Sem permissão para acessar esta análise');
      }
      
      // Busca ambientes, circuitos e interruptores
      const environments = await getAnalysisEnvironments(input.id);
      const circuits = await getAnalysisCircuits(input.id);
      const switches = await getAnalysisSwitches(input.id);
      
      return {
        ...analysis,
        environments,
        circuits,
        switches
      };
    }),

  /**
   * Inicia uma nova análise fazendo upload da imagem
   */
  upload: protectedProcedure
    .input(z.object({
      fileName: z.string(),
      fileData: z.string(), // base64
      fileType: z.string()
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // Decodifica o base64
        const fileBuffer = Buffer.from(input.fileData, 'base64');
        
        // Faz upload para S3
        const analysisId = nanoid();
        const s3Key = `analyses/${ctx.user.id}/${analysisId}/${input.fileName}`;
        const uploadResult = await storagePut(s3Key, fileBuffer, input.fileType);
        
        // Cria registro da análise
        const analysis = await createAnalysis({
          id: analysisId,
          userId: ctx.user.id,
          fileName: input.fileName,
          fileUrl: uploadResult.url,
          status: 'processing'
        });
        
        // Inicia processamento em background (não aguarda)
        processAnalysisInBackground(analysisId, fileBuffer, input.fileName).catch(error => {
          console.error(`Erro ao processar análise ${analysisId}:`, error);
          updateAnalysis(analysisId, {
            status: 'failed',
            errorMessage: error.message
          });
        });
        
        return analysis;
      } catch (error: any) {
        console.error('Erro no upload:', error);
        throw new Error(`Erro ao fazer upload: ${error.message}`);
      }
    }),

  /**
   * Deleta uma análise
   */
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const analysis = await getAnalysis(input.id);
      
      if (!analysis) {
        throw new Error('Análise não encontrada');
      }
      
      if (analysis.userId !== ctx.user.id) {
        throw new Error('Sem permissão para deletar esta análise');
      }
      
      // TODO: Implementar deleção (soft delete ou hard delete)
      // Por enquanto, apenas marca como failed
      await updateAnalysis(input.id, { status: 'failed', errorMessage: 'Deletado pelo usuário' });
      
      return { success: true };
    }),

  /**
   * Exporta os resultados da análise em JSON
   */
  exportJson: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      const analysis = await getAnalysis(input.id);
      
      if (!analysis) {
        throw new Error('Análise não encontrada');
      }
      
      if (analysis.userId !== ctx.user.id) {
        throw new Error('Sem permissão');
      }
      
      const environments = await getAnalysisEnvironments(input.id);
      const circuits = await getAnalysisCircuits(input.id);
      const switches = await getAnalysisSwitches(input.id);
      
      return {
        metadata: {
          analysisId: analysis.id,
          fileName: analysis.fileName,
          createdAt: analysis.createdAt,
          completedAt: analysis.completedAt
        },
        summary: {
          totalEnvironments: environments.length,
          totalCircuits: circuits.length,
          totalSwitches: switches.length
        },
        environments: environments.map(env => ({
          name: env.name,
          area: env.area,
          circuitCount: env.circuitCount,
          switchCount: env.switchCount,
          circuits: env.circuits ? JSON.parse(env.circuits) : []
        })),
        circuits: circuits.map(c => ({
          code: c.code,
          type: c.type,
          environmentId: c.environmentId
        })),
        switches: switches.map(s => ({
          code: s.code,
          type: s.type
        }))
      };
    })
});

/**
 * Processa a análise em background
 */
async function processAnalysisInBackground(
  analysisId: string,
  fileBuffer: Buffer,
  fileName: string
): Promise<void> {
  try {
    // Chama o serviço Python
    const result = await processImage(fileBuffer, fileName);
    
    if (!result.success) {
      throw new Error('Processamento falhou');
    }
    
    // Salva imagem processada no S3
    const processedBuffer = Buffer.from(result.processed_image, 'base64');
    const processedKey = `analyses/${analysisId}/processed.png`;
    const processedUpload = await storagePut(processedKey, processedBuffer, 'image/png');
    
    // Cria ambientes
    for (const env of result.ocr_result.environments) {
      await createEnvironment({
        id: nanoid(),
        analysisId,
        name: env.name,
        coordinates: JSON.stringify({ x: env.x, y: env.y, width: env.width, height: env.height })
      });
    }
    
    // Cria circuitos
    for (const circuit of result.ocr_result.circuits) {
      await createCircuit({
        id: nanoid(),
        analysisId,
        code: circuit.code,
        coordinates: JSON.stringify({ x: circuit.x, y: circuit.y, width: circuit.width, height: circuit.height })
      });
    }
    
    // Cria interruptores
    for (const switchItem of result.ocr_result.switches) {
      await createSwitch({
        id: nanoid(),
        analysisId,
        code: switchItem.code,
        coordinates: JSON.stringify({ x: switchItem.x, y: switchItem.y, width: switchItem.width, height: switchItem.height })
      });
    }
    
    // Atualiza a análise
    await updateAnalysis(analysisId, {
      status: 'completed',
      processedImageUrl: processedUpload.url,
      ocrText: result.ocr_result.full_text,
      analysisData: JSON.stringify(result.stats),
      completedAt: new Date()
    });
    
  } catch (error: any) {
    console.error('Erro no processamento:', error);
    throw error;
  }
}

