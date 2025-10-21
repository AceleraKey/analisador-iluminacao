import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Download, 
  FileJson, 
  Home, 
  Zap, 
  ToggleLeft,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';

interface AnalysisResultsProps {
  analysisId: string;
}

export default function AnalysisResults({ analysisId }: AnalysisResultsProps) {
  const { trpc } = require('@/lib/trpc');
  const [activeTab, setActiveTab] = useState('summary');

  // Busca os dados da análise
  const { data: analysis, isLoading, error } = trpc.analysis.get.useQuery({ id: analysisId });

  const handleExportJson = async () => {
    try {
      const utils = trpc.useUtils();
      const data = await utils.client.analysis.exportJson.query({ id: analysisId });
      
      // Cria um blob e faz download
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analise-${analysisId}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast.success('Arquivo JSON exportado com sucesso!');
    } catch (error: any) {
      toast.error('Erro ao exportar JSON: ' + error.message);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (error || !analysis) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 gap-4">
          <XCircle className="w-12 h-12 text-destructive" />
          <p className="text-muted-foreground">Erro ao carregar análise</p>
        </CardContent>
      </Card>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-500"><CheckCircle2 className="w-3 h-3 mr-1" />Concluída</Badge>;
      case 'processing':
        return <Badge className="bg-blue-500"><Clock className="w-3 h-3 mr-1" />Processando</Badge>;
      case 'failed':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Falhou</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl">{analysis.fileName}</CardTitle>
              <CardDescription className="mt-2">
                Criado em {new Date(analysis.createdAt).toLocaleString('pt-BR')}
              </CardDescription>
            </div>
            {getStatusBadge(analysis.status)}
          </div>
        </CardHeader>
      </Card>

      {/* Resumo Executivo */}
      {analysis.status === 'completed' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Home className="w-4 h-4 text-primary" />
                  Ambientes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{analysis.environments?.length || 0}</p>
                <p className="text-xs text-muted-foreground mt-1">identificados</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Zap className="w-4 h-4 text-primary" />
                  Circuitos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{analysis.circuits?.length || 0}</p>
                <p className="text-xs text-muted-foreground mt-1">detectados</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <ToggleLeft className="w-4 h-4 text-primary" />
                  Interruptores
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{analysis.switches?.length || 0}</p>
                <p className="text-xs text-muted-foreground mt-1">encontrados</p>
              </CardContent>
            </Card>
          </div>

          {/* Tabs com Detalhes */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Detalhes da Análise</CardTitle>
                <Button onClick={handleExportJson} variant="outline" size="sm">
                  <FileJson className="w-4 h-4 mr-2" />
                  Exportar JSON
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="summary">Resumo</TabsTrigger>
                  <TabsTrigger value="environments">Ambientes</TabsTrigger>
                  <TabsTrigger value="circuits">Circuitos</TabsTrigger>
                </TabsList>

                <TabsContent value="summary" className="space-y-4 mt-4">
                  {analysis.processedImageUrl && (
                    <div className="rounded-lg border overflow-hidden">
                      <img
                        src={analysis.processedImageUrl}
                        alt="Planta processada"
                        className="w-full h-auto"
                      />
                    </div>
                  )}
                  
                  {analysis.ocrText && (
                    <div className="p-4 bg-muted rounded-lg">
                      <h4 className="font-semibold mb-2">Texto Extraído (OCR)</h4>
                      <pre className="text-xs whitespace-pre-wrap">{analysis.ocrText.substring(0, 500)}...</pre>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="environments" className="mt-4">
                  <div className="space-y-3">
                    {analysis.environments && analysis.environments.length > 0 ? (
                      analysis.environments.map((env: any) => (
                        <Card key={env.id}>
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base">{env.name}</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              {env.area && (
                                <div>
                                  <span className="text-muted-foreground">Área:</span>
                                  <span className="ml-2 font-medium">{env.area}</span>
                                </div>
                              )}
                              <div>
                                <span className="text-muted-foreground">Circuitos:</span>
                                <span className="ml-2 font-medium">{env.circuitCount || 0}</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Interruptores:</span>
                                <span className="ml-2 font-medium">{env.switchCount || 0}</span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    ) : (
                      <p className="text-center text-muted-foreground py-8">
                        Nenhum ambiente identificado
                      </p>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="circuits" className="mt-4">
                  <div className="space-y-2">
                    {analysis.circuits && analysis.circuits.length > 0 ? (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {analysis.circuits.map((circuit: any) => (
                          <Card key={circuit.id} className="p-4">
                            <div className="flex items-center gap-2">
                              <Zap className="w-4 h-4 text-primary" />
                              <span className="font-semibold">{circuit.code}</span>
                            </div>
                            {circuit.type && (
                              <p className="text-xs text-muted-foreground mt-1">{circuit.type}</p>
                            )}
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <p className="text-center text-muted-foreground py-8">
                        Nenhum circuito identificado
                      </p>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </>
      )}

      {/* Estado de Processamento */}
      {analysis.status === 'processing' && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 gap-4">
            <Loader2 className="w-12 h-12 animate-spin text-primary" />
            <div className="text-center">
              <p className="font-semibold">Processando planta...</p>
              <p className="text-sm text-muted-foreground mt-1">
                Isso pode levar alguns segundos
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Estado de Erro */}
      {analysis.status === 'failed' && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 gap-4">
            <XCircle className="w-12 h-12 text-destructive" />
            <div className="text-center">
              <p className="font-semibold">Falha no processamento</p>
              {analysis.errorMessage && (
                <p className="text-sm text-muted-foreground mt-1">{analysis.errorMessage}</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

