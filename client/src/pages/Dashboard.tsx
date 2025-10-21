import { useState } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import UploadZone from '@/components/UploadZone';
import AnalysisResults from '@/components/AnalysisResults';
import { 
  FileImage, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ArrowLeft,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(true);

  // Busca a lista de análises do usuário
  const { data: analyses, isLoading, refetch } = trpc.analysis.list.useQuery(undefined, {
    enabled: !!user,
    refetchInterval: 3000 // Refetch a cada 3 segundos para atualizar status
  });

  const handleUploadComplete = (analysisId: string) => {
    setSelectedAnalysisId(analysisId);
    setShowUpload(false);
    refetch();
  };

  const handleBackToList = () => {
    setSelectedAnalysisId(null);
    setShowUpload(true);
    refetch();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'processing':
        return <Clock className="w-4 h-4 text-blue-500 animate-pulse" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-destructive" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Concluída';
      case 'processing':
        return 'Processando';
      case 'failed':
        return 'Falhou';
      default:
        return status;
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Acesso Restrito</CardTitle>
            <CardDescription>Você precisa estar autenticado para acessar esta página.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Analisador de Plantas de Iluminação</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Análise automatizada com IA e OCR
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">
                Olá, <span className="font-medium">{user.name || user.email}</span>
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {selectedAnalysisId ? (
          <div className="space-y-6">
            <Button variant="ghost" onClick={handleBackToList}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar para lista
            </Button>
            <AnalysisResults analysisId={selectedAnalysisId} />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Upload Zone */}
            <div className="lg:col-span-2">
              {showUpload && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-semibold mb-2">Nova Análise</h2>
                    <p className="text-sm text-muted-foreground">
                      Faça upload de uma planta de iluminação para análise automática
                    </p>
                  </div>
                  <UploadZone 
                    onUploadComplete={handleUploadComplete}
                    onUploadStart={() => setShowUpload(false)}
                  />
                </div>
              )}
            </div>

            {/* Lista de Análises */}
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold mb-2">Análises Recentes</h2>
                <p className="text-sm text-muted-foreground">
                  {analyses?.length || 0} análise(s) no total
                </p>
              </div>

              <div className="space-y-3">
                {isLoading ? (
                  <Card>
                    <CardContent className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </CardContent>
                  </Card>
                ) : analyses && analyses.length > 0 ? (
                  analyses.map((analysis: any) => (
                    <Card 
                      key={analysis.id}
                      className="cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => {
                        setSelectedAnalysisId(analysis.id);
                        setShowUpload(false);
                      }}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 flex-1 min-w-0">
                            <FileImage className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-sm truncate">{analysis.fileName}</p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {new Date(analysis.createdAt).toLocaleDateString('pt-BR')}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            {getStatusIcon(analysis.status)}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            {getStatusText(analysis.status)}
                          </span>
                          {analysis.status === 'completed' && analysis.analysisData && (
                            <span className="text-muted-foreground">
                              Ver resultados →
                            </span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <Card>
                    <CardContent className="flex flex-col items-center justify-center py-8 text-center">
                      <FileImage className="w-12 h-12 text-muted-foreground mb-3" />
                      <p className="text-sm text-muted-foreground">
                        Nenhuma análise ainda.
                        <br />
                        Faça upload de uma planta para começar!
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

