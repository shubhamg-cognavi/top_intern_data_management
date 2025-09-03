import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Upload, X } from "lucide-react";

interface ProfilePhotoUploaderProps {
  currentPhotoUrl?: string | null;
  onPhotoUpdated?: () => void;
}

export function ProfilePhotoUploader({ currentPhotoUrl, onPhotoUpdated }: ProfilePhotoUploaderProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      // Get upload URL
      const token = localStorage.getItem('studentToken');
      const uploadResponse = await fetch('/api/student/profile-photo/upload-url', {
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
          'Content-Type': file.type,
        },
      });

      if (!fileUploadResponse.ok) {
        throw new Error('Failed to upload file');
      }

      // Update student profile with photo URL
      const updateResponse = await fetch('/api/student/profile-photo', {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ photoURL: uploadURL }),
      });

      if (!updateResponse.ok) {
        throw new Error('Failed to update profile');
      }

      return updateResponse.json();
    },
    onSuccess: () => {
      toast({
        title: "Photo Uploaded",
        description: "Your professional photo has been uploaded successfully.",
      });
      setShowUploadModal(false);
      setSelectedFile(null);
      setPreviewUrl(null);
      queryClient.invalidateQueries({ queryKey: ["/api/student/profile"] });
      onPhotoUpdated?.();
    },
    onError: (error: any) => {
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload photo. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File",
        description: "Please select an image file (JPG, PNG, etc.)",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please select an image smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    setSelectedFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = () => {
    if (!selectedFile) return;
    uploadMutation.mutate(selectedFile);
  };

  const handleCancel = () => {
    setShowUploadModal(false);
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  return (
    <>
      <Card className="border-dashed border-2 border-primary/30 hover:border-primary/50 transition-colors">
        <CardContent className="p-6">
          <div className="flex flex-col items-center text-center space-y-4">
            {currentPhotoUrl ? (
              <div className="relative">
                <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-100">
                  <img 
                    src={currentPhotoUrl} 
                    alt="Profile" 
                    className="w-full h-full object-cover"
                    data-testid="img-current-photo"
                  />
                </div>
              </div>
            ) : (
              <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center">
                <Camera className="w-8 h-8 text-primary/50" />
              </div>
            )}
            
            <div>
              <h4 className="font-medium text-foreground mb-1">Professional Photo</h4>
              <p className="text-sm text-muted-foreground mb-3">
                {currentPhotoUrl 
                  ? "Boost your visibility to recruiters with a professional headshot"
                  : "Add a professional headshot to boost your visibility to recruiters"
                }
              </p>
              <Button 
                size="sm" 
                onClick={() => setShowUploadModal(true)}
                data-testid="button-upload-photo"
                className="flex items-center space-x-2"
              >
                <Camera className="w-4 h-4" />
                <span>{currentPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
              </Button>
              {currentPhotoUrl && (
                <p className="text-xs text-muted-foreground mt-2 text-green-600">
                  ✓ Photo uploaded - Great for recruiter visibility!
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Upload Modal */}
      <Dialog open={showUploadModal} onOpenChange={(open) => !open && handleCancel()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Professional Photo</DialogTitle>
            <DialogDescription>
              Upload a passport-size professional headshot (4:3 aspect ratio recommended). This helps recruiters recognize and remember you.
            </DialogDescription>
          </DialogHeader>
          
          {/* Photo Guidelines */}
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4 space-y-3">
            <div className="flex items-center space-x-2">
              <Camera className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-900 dark:text-blue-100">Professional Photo Guidelines</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="space-y-1">
                <div className="flex items-center space-x-1">
                  <div className="h-1.5 w-1.5 bg-green-500 rounded-full" />
                  <span className="text-blue-800 dark:text-blue-200">Passport-size format</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="h-1.5 w-1.5 bg-green-500 rounded-full" />
                  <span className="text-blue-800 dark:text-blue-200">4:3 aspect ratio</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="h-1.5 w-1.5 bg-green-500 rounded-full" />
                  <span className="text-blue-800 dark:text-blue-200">Clear face visibility</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="h-1.5 w-1.5 bg-green-500 rounded-full" />
                  <span className="text-blue-800 dark:text-blue-200">Simple background</span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center space-x-1">
                  <div className="h-1.5 w-1.5 bg-green-500 rounded-full" />
                  <span className="text-blue-800 dark:text-blue-200">Professional attire</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="h-1.5 w-1.5 bg-green-500 rounded-full" />
                  <span className="text-blue-800 dark:text-blue-200">Good lighting</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="h-1.5 w-1.5 bg-green-500 rounded-full" />
                  <span className="text-blue-800 dark:text-blue-200">Straight-on angle</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="h-1.5 w-1.5 bg-green-500 rounded-full" />
                  <span className="text-blue-800 dark:text-blue-200">No heavy filters</span>
                </div>
              </div>
            </div>
            <p className="text-xs text-blue-700 dark:text-blue-300 italic">
              💡 A professional headshot increases your chances of being noticed by recruiters by 3x!
            </p>
          </div>
          
          <div className="space-y-4">
            {!selectedFile ? (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                <Camera className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-sm text-gray-600 mb-4">
                  Select a passport-size professional headshot photo (4:3 aspect ratio)
                </p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="photo-upload"
                  data-testid="input-photo-file"
                />
                <label htmlFor="photo-upload">
                  <Button variant="outline" asChild>
                    <span className="cursor-pointer">
                      <Upload className="w-4 h-4 mr-2" />
                      Choose Photo
                    </span>
                  </Button>
                </label>
                <p className="text-xs text-gray-500 mt-2">
                  JPG, PNG up to 5MB
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative">
                  <img
                    src={previewUrl!}
                    alt="Preview"
                    className="w-full h-48 object-cover rounded-lg"
                    data-testid="img-photo-preview"
                  />
                  <button
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewUrl(null);
                    }}
                    className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1"
                    data-testid="button-remove-preview"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-sm text-gray-600">
                  <p><strong>File:</strong> {selectedFile.name}</p>
                  <p><strong>Size:</strong> {(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button 
              onClick={handleUpload} 
              disabled={!selectedFile || uploadMutation.isPending}
              data-testid="button-confirm-upload"
            >
              {uploadMutation.isPending ? 'Uploading...' : 'Upload Photo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}