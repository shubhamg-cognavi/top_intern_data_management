import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StudentFormData } from "@/pages/student-form";
import { FileUpload } from "@/components/ui/file-upload";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Check, Upload, CheckCircle, Compass } from "lucide-react";

interface ResumeStepProps {
  formData: StudentFormData;
  updateFormData: (updates: Partial<StudentFormData>) => void;
  isSubmitStep?: boolean;
  onFormReset?: () => void;
}

export default function ResumeStep({ formData, updateFormData, isSubmitStep, onFormReset }: ResumeStepProps) {
  const [showThankYou, setShowThankYou] = useState(false);
  const { toast } = useToast();

  const submitMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const response = await fetch('/api/students', {
        method: 'POST',
        body: data,
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to submit application');
      }
      return response.json();
    },
    onSuccess: (data) => {
      console.log('Submission successful:', data);
      setShowThankYou(true);
      toast({
        title: "Application Submitted!",
        description: "Your application has been successfully submitted. Thank you!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Submission Failed",
        description: error.message || "There was an error submitting your application. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = async () => {
    if (!formData.termsAgreed) {
      toast({
        title: "Agreement Required",
        description: "Please agree to the Terms and Conditions to submit your application.",
        variant: "destructive",
      });
      return;
    }

    if (formData.softSkills.length < 2) {
      toast({
        title: "Minimum Skills Required",
        description: "Please select at least 2 soft skills before submitting.",
        variant: "destructive",
      });
      return;
    }

    const formDataToSubmit = new FormData();
    
    const studentData = {
      ...formData,
      resume: undefined, // Remove file from JSON
    };
    
    formDataToSubmit.append('studentData', JSON.stringify(studentData));
    
    if (formData.resume) {
      formDataToSubmit.append('resume', formData.resume);
    }

    submitMutation.mutate(formDataToSubmit);
  };

  if (isSubmitStep) {
    return (
      <Button
        onClick={handleSubmit}
        disabled={submitMutation.isPending}
        className="ml-auto"
        data-testid="button-submit"
      >
        {submitMutation.isPending ? (
          "Submitting..."
        ) : (
          <>
            <Check className="mr-2 h-4 w-4" />
            Submit Application
          </>
        )}
      </Button>
    );
  }

  return (
    <div>
      <h2 className="text-xl font-semibold text-foreground mb-6">Resume & Submission</h2>
      
      {/* Resume Upload */}
      <div className="mb-8">
        <Label className="text-foreground text-sm font-medium mb-4 block">
          Upload Resume (PDF) *
        </Label>
        <FileUpload
          onFileSelect={(file) => updateFormData({ resume: file })}
          accept=".pdf"
          maxSize={5 * 1024 * 1024} // 5MB
          currentFile={formData.resume}
          data-testid="file-upload-resume"
        />
      </div>

      {/* Terms and Conditions */}
      <div className="mb-8">
        <div className="flex items-start space-x-3">
          <Checkbox
            id="terms"
            checked={formData.termsAgreed}
            onCheckedChange={(checked) => updateFormData({ termsAgreed: checked === true })}
            required
            data-testid="checkbox-terms"
          />
          <Label htmlFor="terms" className="text-sm text-foreground leading-relaxed">
            I agree to the{" "}
            <a href="#" className="text-primary hover:underline">
              Terms and Conditions
            </a>{" "}
            and{" "}
            <a href="#" className="text-primary hover:underline">
              Privacy Policy
            </a>
            . I consent to Cognavi sharing my profile with potential employers and internship providers.
          </Label>
        </div>
      </div>

      {/* Summary */}
      <Card className="bg-muted/50">
        <CardContent className="p-6">
          <h3 className="font-semibold text-foreground mb-4">Profile Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Technical Skills:</span>
              <div className="mt-1">
                {formData.technicalSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {formData.technicalSkills.map((skill) => (
                      <Badge key={skill} variant="secondary" className="text-xs">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <span className="text-muted-foreground">None selected</span>
                )}
              </div>
            </div>
            <div>
              <span className="text-muted-foreground">Soft Skills:</span>
              <div className="mt-1">
                {formData.softSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {formData.softSkills.map((skill) => (
                      <Badge key={skill} variant="secondary" className="text-xs">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <span className="text-destructive">None selected (minimum 2 required)</span>
                )}
              </div>
            </div>
            <div>
              <span className="text-muted-foreground">Projects Added:</span>
              <span className="text-foreground ml-2" data-testid="text-project-count">
                {formData.projects.length}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Resume:</span>
              <span 
                className={formData.resume ? "text-foreground" : "text-destructive"}
                data-testid="text-resume-status"
              >
                {formData.resume ? "Uploaded" : "Not uploaded"}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Thank You Dialog */}
      <Dialog open={showThankYou} onOpenChange={setShowThankYou}>
        <DialogContent className="sm:max-w-md z-[100]">
          <DialogHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
            </div>
            <DialogTitle className="text-2xl font-bold text-center">
              Application Submitted Successfully!
            </DialogTitle>
          </DialogHeader>
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center space-x-2 mb-4">
              <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                <Compass className="text-primary-foreground text-sm" />
              </div>
              <span className="text-lg font-semibold text-foreground">Cognavi Lemons</span>
            </div>
            <p className="text-muted-foreground">
              Thank you for submitting your profile! Our team will review your application and get back to you soon.
            </p>
            <p className="text-sm text-muted-foreground">
              You will receive a confirmation email shortly with your application details.
            </p>
            <Button
              onClick={() => {
                setShowThankYou(false);
                if (onFormReset) {
                  onFormReset();
                }
              }}
              className="w-full mt-6"
              data-testid="button-return-home"
            >
              Return to Home
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
