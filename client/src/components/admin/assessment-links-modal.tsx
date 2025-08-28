import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { type Student } from "@shared/schema";
import { Play, PieChart, Link2 } from "lucide-react";

interface AssessmentLinksModalProps {
  student: Student;
  trigger?: React.ReactNode;
}

export default function AssessmentLinksModal({ student, trigger }: AssessmentLinksModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [videoResumeUrl, setVideoResumeUrl] = useState("");
  const [psychometricUrl, setPsychometricUrl] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch existing assessment links
  const { data: assessmentLinks } = useQuery({
    queryKey: [`/api/admin/assessment-links/${student.id}`],
    queryFn: async () => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/assessment-links/${student.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch assessment links');
      return response.json();
    },
    enabled: isOpen,
  });

  // Update local state when data is loaded
  useEffect(() => {
    if (assessmentLinks) {
      setVideoResumeUrl(assessmentLinks.videoResumeUrl || "");
      setPsychometricUrl(assessmentLinks.psychometricUrl || "");
    }
  }, [assessmentLinks]);

  const updateAssessmentLinksMutation = useMutation({
    mutationFn: async (linkData: { studentId: string; videoResumeUrl?: string; psychometricUrl?: string }) => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/assessment-links', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(linkData),
      });
      if (!response.ok) throw new Error('Failed to update assessment links');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Assessment Links Updated",
        description: `Links updated for ${student.name || student.email}`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/assessment-links/${student.id}`] });
      setIsOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Update Links",
        description: error.message || "Unable to update assessment links. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!videoResumeUrl.trim() && !psychometricUrl.trim()) {
      toast({
        title: "No Links Provided",
        description: "Please provide at least one assessment link.",
        variant: "destructive",
      });
      return;
    }

    updateAssessmentLinksMutation.mutate({
      studentId: student.id,
      videoResumeUrl: videoResumeUrl.trim() || undefined,
      psychometricUrl: psychometricUrl.trim() || undefined,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" variant="outline" data-testid="button-manage-assessments">
            <Link2 className="h-4 w-4 mr-2" />
            Manage Assessments
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Assessment Links for {student.name || student.email}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Current Status */}
          <div className="bg-muted p-4 space-y-3">
            <h4 className="font-medium text-foreground">Current Status</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <Play className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">Video Resume:</span>
                <span className={`font-medium ${student.videoIntro ? 'text-green-600' : 'text-orange-600'}`}>
                  {student.videoIntro ? 'Submitted' : 'Pending'}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <PieChart className="h-4 w-4 text-accent" />
                <span className="text-muted-foreground">Assessment:</span>
                <span className={`font-medium ${student.psychometricResults ? 'text-green-600' : 'text-orange-600'}`}>
                  {student.psychometricResults ? 'Completed' : 'Pending'}
                </span>
              </div>
            </div>
          </div>

          <div>
            <Label htmlFor="videoResumeUrl" className="flex items-center space-x-2 mb-2">
              <Play className="h-4 w-4 text-primary" />
              <span>Video Resume Link</span>
            </Label>
            <Input
              id="videoResumeUrl"
              value={videoResumeUrl}
              onChange={(e) => setVideoResumeUrl(e.target.value)}
              placeholder="Enter video resume recording link..."
              data-testid="input-video-resume-url"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Provide a link where the student can record their video resume (e.g., Loom, Google Meet recording, etc.)
            </p>
          </div>

          <div>
            <Label htmlFor="psychometricUrl" className="flex items-center space-x-2 mb-2">
              <PieChart className="h-4 w-4 text-accent" />
              <span>Psychometric Assessment Link</span>
            </Label>
            <Input
              id="psychometricUrl"
              value={psychometricUrl}
              onChange={(e) => setPsychometricUrl(e.target.value)}
              placeholder="Enter psychometric assessment link..."
              data-testid="input-psychometric-url"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Provide a link to the personality/psychometric assessment tool
            </p>
          </div>

          {/* Instructions */}
          <div className="bg-blue-50 p-4 text-sm text-blue-800">
            <h4 className="font-medium mb-2">Instructions for Students:</h4>
            <ul className="list-disc list-inside space-y-1">
              <li>Students will receive these links as part of their assessment requirements</li>
              <li>Video resumes should be 2-3 minutes introducing themselves and their qualifications</li>
              <li>Psychometric assessments help understand personality traits and work preferences</li>
            </ul>
          </div>

          <div className="flex justify-end space-x-3">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setIsOpen(false)}
              disabled={updateAssessmentLinksMutation.isPending}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={updateAssessmentLinksMutation.isPending}
              data-testid="button-save-assessment-links"
            >
              {updateAssessmentLinksMutation.isPending ? "Saving..." : "Save Links"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}