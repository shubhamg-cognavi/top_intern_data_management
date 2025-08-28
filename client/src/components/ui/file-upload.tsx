import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Upload, X, FileText } from "lucide-react";

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  maxSize?: number;
  currentFile?: File;
  className?: string;
  "data-testid"?: string;
}

export function FileUpload({ 
  onFileSelect, 
  accept = "*", 
  maxSize = 5 * 1024 * 1024, 
  currentFile, 
  className,
  "data-testid": testId
}: FileUploadProps) {
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (file: File | null) => {
    if (!file) return;

    if (file.size > maxSize) {
      alert(`File size must be less than ${Math.round(maxSize / (1024 * 1024))}MB`);
      return;
    }

    onFileSelect(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileChange(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const removeFile = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onFileSelect(null as any);
  };

  return (
    <div className={cn("space-y-4", className)} data-testid={testId}>
      <div
        className={cn(
          "border-2 border-dashed rounded-lg p-8 text-center transition-colors",
          dragOver ? "border-primary bg-primary/5" : "border-input",
          "hover:border-primary hover:bg-primary/5"
        )}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <div className="mb-4">
          <Button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            data-testid="button-choose-file"
          >
            Choose File
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
            className="hidden"
            data-testid="input-file-hidden"
          />
        </div>
        <p className="text-sm text-muted-foreground">
          Drag and drop your file here, or click to browse
        </p>
        <p className="text-xs text-muted-foreground mt-2">
          Maximum file size: {Math.round(maxSize / (1024 * 1024))}MB
        </p>
      </div>

      {currentFile && (
        <div className="flex items-center justify-between p-3 bg-muted rounded-lg" data-testid="file-selected">
          <div className="flex items-center space-x-3">
            <FileText className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium text-foreground" data-testid="text-file-name">
              {currentFile.name}
            </span>
            <span className="text-xs text-muted-foreground">
              ({Math.round(currentFile.size / 1024)}KB)
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={removeFile}
            data-testid="button-remove-file"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
