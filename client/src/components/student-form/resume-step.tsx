import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StudentFormData } from "@/pages/student-form";
import { FileUpload } from "@/components/ui/file-upload";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { 
  Check, 
  Upload, 
  CheckCircle, 
  Compass, 
  Award, 
  Star, 
  TrendingUp, 
  Users, 
  Eye,
  AlertCircle,
  Target,
  Trophy,
  Zap,
  Shield
} from "lucide-react";

interface ResumeStepProps {
  formData: StudentFormData;
  updateFormData: (updates: Partial<StudentFormData>) => void;
  isSubmitStep?: boolean;
  onFormReset?: () => void;
}

export default function ResumeStep({ formData, updateFormData, isSubmitStep, onFormReset }: ResumeStepProps) {
  const [showThankYou, setShowThankYou] = useState(false);
  const [passcode, setPasscode] = useState('');
  const { toast } = useToast();

  // Calculate profile completion score
  const profileCompletion = useMemo(() => {
    let score = 0;
    const maxScore = 100;
    
    // Basic info (30 points)
    if (formData.name.trim()) score += 5;
    if (formData.email.trim()) score += 5;
    if (formData.phone.trim()) score += 5;
    if (formData.university.trim()) score += 5;
    if (formData.degree.trim()) score += 5;
    if (formData.course.trim()) score += 5;
    
    // Skills (25 points)
    if (formData.technicalSkills.length >= 3) score += 15;
    else if (formData.technicalSkills.length >= 1) score += 8;
    
    if (formData.softSkills.length >= 2) score += 10;
    else if (formData.softSkills.length >= 1) score += 5;
    
    // Preferences (15 points)
    if (formData.internshipRoles.length >= 1) score += 5;
    if (formData.internshipMode.trim()) score += 5;
    if (formData.stipendRange.trim()) score += 5;
    
    // Projects (20 points)
    const validProjects = formData.projects.filter(p => 
      p.title.trim() && p.description.trim() && p.category.trim() && p.skillsUsed.length >= 1
    );
    if (validProjects.length >= 2) score += 20;
    else if (validProjects.length >= 1) score += 12;
    
    // Resume (10 points)
    if (formData.resume) score += 10;
    
    return Math.min(score, maxScore);
  }, [formData]);

  // Determine badges based on profile completion and content
  const badges = useMemo(() => {
    const earnedBadges = [];
    
    if (profileCompletion >= 80) {
      earnedBadges.push({ 
        name: "Profile Master", 
        icon: Trophy, 
        color: "bg-yellow-100 text-yellow-800",
        description: "80%+ profile completion"
      });
    }
    
    if (formData.technicalSkills.length >= 5) {
      earnedBadges.push({ 
        name: "Tech Enthusiast", 
        icon: Zap, 
        color: "bg-blue-100 text-blue-800",
        description: "5+ technical skills"
      });
    }
    
    if (formData.projects.filter(p => p.title.trim() && p.description.trim()).length >= 2) {
      earnedBadges.push({ 
        name: "Project Builder", 
        icon: Target, 
        color: "bg-green-100 text-green-800",
        description: "2+ projects showcased"
      });
    }
    
    if (formData.technicalSkills.some(s => s.proficiencyLevel === 'advanced')) {
      earnedBadges.push({ 
        name: "Advanced Practitioner", 
        icon: Star, 
        color: "bg-purple-100 text-purple-800",
        description: "Advanced proficiency in skills"
      });
    }
    
    if (profileCompletion === 100) {
      earnedBadges.push({ 
        name: "Completion Champion", 
        icon: Award, 
        color: "bg-gold-100 text-gold-800",
        description: "100% profile completion"
      });
    }
    
    return earnedBadges;
  }, [formData, profileCompletion]);

  // Readiness checks
  const readinessChecks = useMemo(() => {
    return [
      {
        label: "Basic Information",
        completed: !!(formData.name && formData.email && formData.phone && formData.university && formData.degree && formData.course),
        required: true
      },
      {
        label: "Technical Skills (min 1)",
        completed: formData.technicalSkills.length >= 1,
        required: true
      },
      {
        label: "Soft Skills (min 2)",
        completed: formData.softSkills.length >= 2,
        required: true
      },
      {
        label: "Internship Preferences",
        completed: !!(formData.internshipRoles.length >= 1 && formData.internshipMode && formData.stipendRange),
        required: true
      },
      {
        label: "Projects (optional)",
        completed: formData.projects.filter(p => p.title.trim() && p.description.trim() && p.category && p.skillsUsed.length >= 1).length >= 1,
        required: false
      },
      {
        label: "Resume Upload (optional)",
        completed: !!formData.resume,
        required: false
      },
      {
        label: "Terms Agreement",
        completed: formData.termsAgreed,
        required: true
      },
      {
        label: "Video Introduction",
        completed: !!formData.videoIntro?.trim(),
        required: false
      }
    ];
  }, [formData]);

  const requiredChecks = readinessChecks.filter(check => check.required);
  const completedRequired = requiredChecks.filter(check => check.completed).length;
  const isReadyToSubmit = requiredChecks.every(check => check.completed);

  const uploadResumeMutation = useMutation({
    mutationFn: async (file: File) => {
      // Get upload URL
      const uploadUrlResponse = await fetch('/api/student/resume/upload-url', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('studentToken')}`,
        },
      });
      if (!uploadUrlResponse.ok) {
        throw new Error('Failed to get upload URL');
      }
      const { uploadURL } = await uploadUrlResponse.json();

      // Upload file to cloud storage
      const uploadResponse = await fetch(uploadURL, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': 'application/pdf',
        },
      });
      if (!uploadResponse.ok) {
        throw new Error('Failed to upload resume');
      }

      // Update student record with resume URL
      const updateResponse = await fetch('/api/student/resume', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('studentToken')}`,
        },
        body: JSON.stringify({
          resumeURL: uploadURL,
          fileName: file.name,
        }),
      });
      if (!updateResponse.ok) {
        throw new Error('Failed to save resume information');
      }

      return uploadURL;
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (studentData: any) => {
      const response = await fetch('/api/students', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('studentToken')}`,
        },
        body: JSON.stringify(studentData),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to submit application');
      }
      return response.json();
    },
    onSuccess: (data) => {
      console.log('Submission successful:', data);
      
      // Store the 4-digit passcode from response
      const generatedPasscode = data.otp || data.passcode || Math.floor(1000 + Math.random() * 9000).toString();
      setPasscode(generatedPasscode);
      localStorage.setItem('tempEmail', formData.email);
      localStorage.setItem('tempPasscode', generatedPasscode);
      
      // Show thank you dialog with passcode
      setShowThankYou(true);
      
      // Auto redirect after 5 seconds to login page
      setTimeout(() => {
        window.location.href = `/student/login?email=${encodeURIComponent(formData.email)}`;
      }, 5000);
      
      toast({
        title: "Application Submitted Successfully!",
        description: `Your 4-digit login code is: ${generatedPasscode}. Please remember it!`,
        duration: 8000,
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
    // Comprehensive validation
    if (!isReadyToSubmit) {
      const missingRequirements = requiredChecks.filter(check => !check.completed);
      toast({
        title: "Profile Incomplete",
        description: `Please complete: ${missingRequirements.map(req => req.label).join(', ')}`,
        variant: "destructive",
      });
      return;
    }

    try {
      // First, upload resume to cloud storage if present
      if (formData.resume) {
        toast({
          title: "Uploading Resume",
          description: "Uploading your resume to secure cloud storage...",
        });
        await uploadResumeMutation.mutateAsync(formData.resume);
      }

      // Prepare student data with enhanced structure
      const studentData = {
        ...formData,
        technicalSkills: formData.technicalSkills,
        softSkills: formData.softSkills,
        projects: formData.projects,
        profileCompletionScore: profileCompletion,
        badges: badges.map(b => b.name),
        resume: undefined, // Resume is handled separately via cloud storage
      };

      // Submit the student data (without files)
      submitMutation.mutate(studentData);
    } catch (error) {
      toast({
        title: "Upload Failed",
        description: "Failed to upload resume. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (isSubmitStep) {
    return (
      <Button
        onClick={handleSubmit}
        disabled={submitMutation.isPending || uploadResumeMutation.isPending || !isReadyToSubmit}
        className={`ml-auto ${isReadyToSubmit ? 'bg-green-600 hover:bg-green-700' : ''}`}
        data-testid="button-submit"
      >
        {uploadResumeMutation.isPending ? (
          "Uploading Resume..."
        ) : submitMutation.isPending ? (
          "Submitting..."
        ) : (
          <>
            <Check className="mr-2 h-4 w-4" />
            {isReadyToSubmit ? "Submit Application" : `Complete Profile (${completedRequired}/${requiredChecks.length})`}
          </>
        )}
      </Button>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-foreground mb-6">Profile Review & Submission</h2>
      
      {/* Profile Completion Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <span>Profile Completion</span>
            <Badge variant="secondary">{profileCompletion}%</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Progress value={profileCompletion} className="h-3" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="space-y-2">
                <p className="font-medium">Completion Status:</p>
                <div className="space-y-1">
                  {profileCompletion >= 90 && <p className="text-green-600">🎉 Excellent! Your profile stands out</p>}
                  {profileCompletion >= 70 && profileCompletion < 90 && <p className="text-blue-600">👍 Good profile, consider adding more details</p>}
                  {profileCompletion >= 50 && profileCompletion < 70 && <p className="text-orange-600">⚡ Getting there, add more information</p>}
                  {profileCompletion < 50 && <p className="text-red-600">📋 More information needed</p>}
                </div>
              </div>
              <div className="space-y-2">
                <p className="font-medium">Profile Benefits:</p>
                <div className="space-y-1 text-xs text-muted-foreground">
                  {profileCompletion >= 80 && <p>✓ Higher visibility to recruiters</p>}
                  {profileCompletion >= 60 && <p>✓ Eligible for premium opportunities</p>}
                  {profileCompletion >= 40 && <p>✓ Basic matching with internships</p>}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Badges Section */}
      {badges.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Award className="h-5 w-5 text-primary" />
              <span>Achievements Earned</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {badges.map((badge, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 border rounded-lg">
                  <div className={`p-2 rounded-full ${badge.color}`}>
                    <badge.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{badge.name}</p>
                    <p className="text-xs text-muted-foreground">{badge.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Readiness Checklist */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Shield className="h-5 w-5 text-primary" />
            <span>Submission Readiness</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {readinessChecks.map((check, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center ${
                    check.completed ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
                  }`}>
                    {check.completed ? <Check className="h-3 w-3" /> : <span className="w-3 h-3 rounded-full bg-gray-300" />}
                  </div>
                  <span className={`text-sm ${check.completed ? 'text-foreground' : 'text-muted-foreground'}`}>
                    {check.label}
                  </span>
                  {check.required && <Badge variant="outline" className="text-xs">Required</Badge>}
                </div>
                {!check.completed && check.required && (
                  <AlertCircle className="h-4 w-4 text-orange-500" />
                )}
              </div>
            ))}
          </div>
          {!isReadyToSubmit && (
            <Alert className="mt-4 border-orange-200 bg-orange-50">
              <AlertCircle className="h-4 w-4 text-orange-600" />
              <AlertDescription className="text-orange-800">
                Complete all required items to submit your application. 
                You're {completedRequired}/{requiredChecks.length} items ready!
              </AlertDescription>
            </Alert>
          )}
          {isReadyToSubmit && (
            <Alert className="mt-4 border-green-200 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                🎉 Great! Your profile is ready for submission. All requirements completed!
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Resume Upload */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Upload className="h-5 w-5 text-primary" />
            <span>Resume Upload</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <FileUpload
            onFileSelect={(file) => updateFormData({ resume: file })}
            accept=".pdf"
            maxSize={5 * 1024 * 1024} // 5MB
            currentFile={formData.resume}
            data-testid="file-upload-resume"
          />
          <p className="text-sm text-muted-foreground mt-2">
            Upload your latest resume in PDF format (max 5MB). Make sure it highlights your skills and projects.
          </p>
        </CardContent>
      </Card>

      {/* Profile Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Eye className="h-5 w-5 text-primary" />
            <span>Profile Summary</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="space-y-3">
              <div>
                <span className="font-medium text-muted-foreground">Academic Info:</span>
                <p className="text-foreground">
                  {formData.degree && formData.course ? 
                    `${formData.degree} in ${formData.course}` : 
                    'Not completed'
                  }
                </p>
              </div>
              <div>
                <span className="font-medium text-muted-foreground">Technical Skills:</span>
                <div className="mt-1">
                  {formData.technicalSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {formData.technicalSkills.slice(0, 3).map((skill, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {skill.skillName} ({skill.proficiencyLevel})
                        </Badge>
                      ))}
                      {formData.technicalSkills.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{formData.technicalSkills.length - 3} more
                        </Badge>
                      )}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">None selected</span>
                  )}
                </div>
              </div>
              <div>
                <span className="font-medium text-muted-foreground">Soft Skills:</span>
                <div className="mt-1">
                  {formData.softSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {formData.softSkills.map((skill, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {skill.skillName}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <span className="text-destructive">None selected (minimum 2 required)</span>
                  )}
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <span className="font-medium text-muted-foreground">Internship Preferences:</span>
                <p className="text-foreground">
                  {formData.internshipRoles.length > 0 && formData.internshipMode ? 
                    `${formData.internshipRoles.length} role(s) selected (${formData.internshipMode})` : 
                    'Not specified'
                  }
                </p>
              </div>
              <div>
                <span className="font-medium text-muted-foreground">Projects:</span>
                <p className="text-foreground">
                  {formData.projects.filter(p => p.title.trim()).length} project(s) added
                </p>
              </div>
              <div>
                <span className="font-medium text-muted-foreground">Resume:</span>
                <span className={formData.resume ? "text-green-600" : "text-destructive"}>
                  {formData.resume ? "✓ Uploaded" : "✗ Not uploaded"}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Terms and Conditions */}
      <Card>
        <CardContent className="pt-6">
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
              <a href="https://students.cognavi.com/terms/freshers" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                Terms and Conditions
              </a>{" "}
              and{" "}
              <a href="https://www.cognavi.com/privacy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                Privacy Policy
              </a>
              . I consent to Cognavi sharing my profile with potential employers and internship providers for matching opportunities.
            </Label>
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
              <span className="text-lg font-semibold text-foreground">Cognavi</span>
            </div>
            <p className="text-muted-foreground mb-6">
              Thank you for submitting your profile! Here's your 4-digit login code for future access:
            </p>
            
            {/* 4-Digit Passcode Display */}
            <div className="bg-gradient-to-r from-primary/10 to-secondary/10 p-6 rounded-lg border-2 border-primary/20 mb-6">
              <p className="text-sm text-muted-foreground text-center mb-2">Your 4-Digit Login Code</p>
              <div className="text-center">
                <span className="text-4xl font-bold font-mono tracking-[0.5em] text-primary bg-white dark:bg-gray-800 px-6 py-3 rounded-lg border-2 border-primary/30">
                  {passcode}
                </span>
              </div>
              <p className="text-xs text-center text-red-600 font-medium mt-3">
                ⚠️ Please write this down - you'll need it to sign in!
              </p>
            </div>
            
            <div className="bg-muted/50 p-4 rounded-lg mb-4">
              <p className="text-sm font-medium">Your Profile Score: {profileCompletion}%</p>
              <p className="text-xs text-muted-foreground mt-1">
                {badges.length} achievement{badges.length !== 1 ? 's' : ''} earned
              </p>
            </div>
            
            <div className="text-center text-sm text-muted-foreground space-y-2">
              <p className="font-medium">Next Steps:</p>
              <p>• Save your 4-digit code securely</p>
              <p>• You'll be redirected to sign in shortly</p>
              <p>• Our team will review your profile</p>
            </div>
            <div className="space-y-3 mt-6">
              <Button
                onClick={() => {
                  window.location.href = `/student/login?email=${encodeURIComponent(formData.email)}`;
                }}
                className="w-full bg-primary hover:bg-primary/90"
                data-testid="button-proceed-to-login"
              >
                Proceed to Sign In
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowThankYou(false);
                  if (onFormReset) {
                    onFormReset();
                  }
                }}
                className="w-full"
                data-testid="button-return-home"
              >
                Return to Home
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}