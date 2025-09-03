import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileText, X, Check } from "lucide-react";

interface ResumeUploaderProps {
  currentResumeUrl?: string;
  onResumeUpdated?: () => void;
}

export function ResumeUploader({ currentResumeUrl, onResumeUpdated }: ResumeUploaderProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewName, setPreviewName] = useState<string | null>(null);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      // Get upload URL
      const token = localStorage.getItem('studentToken');
      const uploadResponse = await fetch('/api/student/resume/upload-url', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!uploadResponse.ok) {
        throw new Error('Failed to get upload URL');
      }
      
      const { uploadURL } = await uploadResponse.json();

      // Upload file to storage
      const fileUploadResponse = await fetch(uploadURL, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': 'application/pdf',
        },
      });

      if (!fileUploadResponse.ok) {
        throw new Error('Failed to upload file');
      }

      // Update student profile with resume URL
      const updateResponse = await fetch('/api/student/resume', {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          resumeURL: uploadURL,
          fileName: file.name 
        }),
      });

      if (!updateResponse.ok) {
        throw new Error('Failed to update profile');
      }

      return updateResponse.json();
    },
    onSuccess: () => {
      toast({
        title: "Resume Updated",
        description: "Your resume has been uploaded successfully.",
      });
      setShowUploadModal(false);
      setSelectedFile(null);
      setPreviewName(null);
      queryClient.invalidateQueries({ queryKey: ["/api/student/profile"] });
      onResumeUpdated?.();
    },
    onError: (error: any) => {
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload resume. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (file.type !== 'application/pdf') {
      toast({
        title: "Invalid File Type",
        description: "Please upload a PDF file only.",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Resume must be less than 5MB.",
        variant: "destructive",
      });
      return;
    }

    setSelectedFile(file);
    setPreviewName(file.name);
  };

  const handleUpload = () => {
    if (selectedFile) {
      uploadMutation.mutate(selectedFile);
    }
  };

  const handleCancel = () => {
    setShowUploadModal(false);
    setSelectedFile(null);
    setPreviewName(null);
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setShowUploadModal(true)}
        className="gap-2"
        data-testid="button-update-resume"
      >
        <Upload className="w-4 h-4" />
        {currentResumeUrl ? "Update Resume" : "Upload Resume"}
      </Button>

      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              {currentResumeUrl ? "Update Resume" : "Upload Resume"}
            </DialogTitle>
            <DialogDescription>
              Upload your latest resume in PDF format (max 5MB).
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* File Input */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <input
                type="file"
                accept="application/pdf"
                onChange={handleFileSelect}
                className="hidden"
                id="resume-upload"
                data-testid="input-resume-file"
              />
              <label
                htmlFor="resume-upload"
                className="cursor-pointer"
              >
                <div className="space-y-2">
                  <Upload className="w-8 h-8 mx-auto text-gray-400" />
                  <div className="text-sm">
                    <span className="font-medium">Click to upload</span> or drag and drop
                  </div>
                  <div className="text-xs text-gray-500">PDF only, max 5MB</div>
                </div>
              </label>
            </div>

            {/* Selected File Preview */}
            {selectedFile && (
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-green-600" />
                  <span className="text-sm font-medium text-green-800">
                    {previewName}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedFile(null);
                    setPreviewName(null);
                  }}
                  className="h-6 w-6 p-0 text-green-600 hover:text-green-800"
                  data-testid="button-remove-file"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}

            {/* Current Resume Info */}
            {currentResumeUrl && !selectedFile && (
              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-800">
                    Current resume is already uploaded
                  </span>
                </div>
                <p className="text-xs text-blue-600 mt-1">
                  Select a new PDF file to replace it
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              data-testid="button-cancel-upload"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleUpload}
              disabled={!selectedFile || uploadMutation.isPending}
              data-testid="button-confirm-upload"
            >
              {uploadMutation.isPending ? (
                "Uploading..."
              ) : (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  {currentResumeUrl ? "Update Resume" : "Upload Resume"}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}