import { useState, useCallback } from 'react';
import { Upload, FileImage, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';

interface UploadZoneProps {
  onUploadComplete: (analysisId: string) => void;
  onUploadStart?: () => void;
}

export default function UploadZone({ onUploadComplete, onUploadStart }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const validateFile = (file: File): boolean => {
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];
    const maxSize = 10 * 1024 * 1024; // 10MB

    if (!allowedTypes.includes(file.type)) {
      toast.error('Tipo de arquivo não suportado. Use PNG, JPG ou PDF.');
      return false;
    }

    if (file.size > maxSize) {
      toast.error('Arquivo muito grande. Tamanho máximo: 10MB');
      return false;
    }

    return true;
  };

  const handleFile = (file: File) => {
    if (!validateFile(file)) {
      return;
    }

    setSelectedFile(file);

    // Cria preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFile(files[0]);
    }
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    onUploadStart?.();

    try {
      // Converte para base64
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = (e.target?.result as string).split(',')[1];

        // Chama a API via tRPC
        const { trpc } = await import('@/lib/trpc');
        const utils = trpc.useUtils();
        
        const result = await utils.client.analysis.upload.mutate({
          fileName: selectedFile.name,
          fileData: base64,
          fileType: selectedFile.type
        });

        toast.success('Upload realizado! Processando planta...');
        onUploadComplete(result.id);
        
        // Limpa o formulário
        setSelectedFile(null);
        setPreview(null);
      };

      reader.readAsDataURL(selectedFile);
    } catch (error: any) {
      console.error('Erro no upload:', error);
      toast.error(error.message || 'Erro ao fazer upload');
    } finally {
      setIsUploading(false);
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    setPreview(null);
  };

  return (
    <Card className="p-6">
      {!selectedFile ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`
            border-2 border-dashed rounded-lg p-12 text-center transition-colors
            ${isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}
          `}
        >
          <div className="flex flex-col items-center gap-4">
            <div className="rounded-full bg-primary/10 p-6">
              <Upload className="w-12 h-12 text-primary" />
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-2">
                Arraste sua planta de iluminação aqui
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                ou clique para selecionar um arquivo
              </p>
              <p className="text-xs text-muted-foreground">
                Formatos aceitos: PNG, JPG, PDF • Tamanho máximo: 10MB
              </p>
            </div>

            <label htmlFor="file-input">
              <Button variant="outline" asChild>
                <span>
                  <FileImage className="w-4 h-4 mr-2" />
                  Selecionar Arquivo
                </span>
              </Button>
            </label>
            <input
              id="file-input"
              type="file"
              accept=".png,.jpg,.jpeg,.pdf"
              onChange={handleFileInput}
              className="hidden"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <FileImage className="w-8 h-8 text-primary" />
              <div>
                <p className="font-medium">{selectedFile.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={clearFile}
              disabled={isUploading}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          {preview && (
            <div className="rounded-lg border overflow-hidden">
              <img
                src={preview}
                alt="Preview"
                className="w-full h-64 object-contain bg-muted"
              />
            </div>
          )}

          <Button
            onClick={handleUpload}
            disabled={isUploading}
            className="w-full"
            size="lg"
          >
            {isUploading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Enviando...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Iniciar Análise
              </>
            )}
          </Button>
        </div>
      )}
    </Card>
  );
}

