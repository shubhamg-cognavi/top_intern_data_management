import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StudentFormData } from "@/pages/student-form";
import UniversitySelect from "@/components/university-select";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { CheckCircle, User, Key, Copy, Shield, RefreshCw, Share2 } from "lucide-react";

interface PersonalDetailsStepProps {
  formData: StudentFormData;
  updateFormData: (updates: Partial<StudentFormData>) => void;
}

interface TempProfile {
  studentId: string;
  tempPassword: string;
  student: {
    id: string;
    name: string;
    email: string;
    profileCompletionScore: number;
  };
}

interface Course {
  id: string;
  name: string;
  degree: string;
  category: string;
}

export default function PersonalDetailsStep({ formData, updateFormData }: PersonalDetailsStepProps) {
  const [selectedDegree, setSelectedDegree] = useState(formData.degree || "");
  const [showTempProfile, setShowTempProfile] = useState(false);
  const [tempProfile, setTempProfile] = useState<TempProfile | null>(null);
  const [hasCreatedProfile, setHasCreatedProfile] = useState(false);
  const { toast } = useToast();
  
  // Fetch courses based on selected degree
  const { data: courses = [] } = useQuery<Course[]>({
    queryKey: ['/api/courses', ...(selectedDegree ? [`?degree=${selectedDegree}`] : [])],
    enabled: !!selectedDegree,
  });

  // Update degree in form data when it changes
  useEffect(() => {
    if (selectedDegree !== formData.degree) {
      updateFormData({ 
        degree: selectedDegree,
        course: "" // Reset course when degree changes
      });
    }
  }, [selectedDegree, formData.degree, updateFormData]);

  // Check if basic required fields are filled
  const isBasicInfoComplete = formData.name.trim() && 
                               formData.email.trim() && 
                               formData.phone.trim() && 
                               formData.university.trim();

  // Temporary profile creation mutation
  const createTempProfileMutation = useMutation({
    mutationFn: async (data: { name: string; email: string; phone: string; university: string; degree?: string; course?: string }) => {
      const response = await apiRequest('POST', '/api/student/create-temp-profile', data);
      return response.json();
    },
    onSuccess: (data: TempProfile) => {
      setTempProfile(data);
      setHasCreatedProfile(true);
      setShowTempProfile(true);
      
      // Store temp profile data for later use
      localStorage.setItem('tempStudentId', data.studentId);
      localStorage.setItem('tempStudentEmail', data.student.email);
      
      toast({
        title: "Profile Created Successfully!",
        description: `Your temporary profile has been created. Your tracking ID is: ${data.studentId.slice(0, 8)}`,
        duration: 5000,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Profile Creation Failed",
        description: error.message || "Unable to create temporary profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleCreateTempProfile = () => {
    if (!isBasicInfoComplete) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields first.",
        variant: "destructive",
      });
      return;
    }

    createTempProfileMutation.mutate({
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      university: formData.university,
      degree: formData.degree,
      course: formData.course,
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: "Information copied to clipboard.",
    });
  };

  // Reset access code mutation
  const resetCodeMutation = useMutation({
    mutationFn: async (studentId: string) => {
      const response = await apiRequest('POST', '/api/student/reset-access-code', { studentId });
      return response.json();
    },
    onSuccess: (data) => {
      setTempProfile(prev => prev ? { ...prev, tempPassword: data.newTempPassword } : null);
      toast({
        title: "Access Code Reset!",
        description: `Your new 4-digit code is: ${data.newTempPassword}`,
        duration: 5000,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Reset Failed",
        description: error.message || "Unable to reset access code. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleResetCode = () => {
    if (tempProfile?.studentId) {
      resetCodeMutation.mutate(tempProfile.studentId);
    }
  };

  const handleShareProfile = () => {
    if (!tempProfile) return;
    
    const shareText = `🎓 Cognavi Student Profile Created!

📋 Tracking ID: ${tempProfile.studentId.slice(0, 8).toUpperCase()}
🔐 Access Code: ${tempProfile.tempPassword}

Use these credentials to:
• Track your application status
• Receive updates on offers  
• Access your profile anytime

🌐 Login at: ${window.location.origin}/student/login

#Cognavi #StudentProfile #CareerOpportunity`;

    if (navigator.share) {
      navigator.share({
        title: 'My Cognavi Student Profile',
        text: shareText,
      }).catch(() => {
        // Fallback to clipboard if native sharing fails
        copyToClipboard(shareText);
      });
    } else {
      copyToClipboard(shareText);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold text-foreground mb-6">Personal Information</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <Label htmlFor="name" className="text-foreground">Full Name *</Label>
          <Input
            id="name"
            type="text"
            placeholder="Enter your full name"
            value={formData.name}
            onChange={(e) => updateFormData({ name: e.target.value })}
            className="mt-2"
            required
            data-testid="input-name"
          />
        </div>
        <div>
          <Label htmlFor="email" className="text-foreground">Email Address *</Label>
          <Input
            id="email"
            type="email"
            placeholder="your.email@university.edu"
            value={formData.email}
            onChange={(e) => updateFormData({ email: e.target.value })}
            className="mt-2"
            required
            data-testid="input-email"
          />
        </div>
        <div>
          <Label htmlFor="phone" className="text-foreground">Phone Number *</Label>
          <Input
            id="phone"
            type="tel"
            placeholder="+91 9876543210"
            value={formData.phone}
            onChange={(e) => updateFormData({ phone: e.target.value })}
            className="mt-2"
            required
            data-testid="input-phone"
          />
        </div>
        <div>
          <Label htmlFor="university" className="text-foreground">University *</Label>
          <UniversitySelect
            value={formData.university}
            onChange={(value) => updateFormData({ university: value })}
            placeholder="Search and select your university..."
            className="mt-2"
          />
        </div>
        <div className="md:col-span-2">
          <Label className="text-foreground mb-4 block">Academic Information</Label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Degree Selection */}
            <div>
              <Label className="text-foreground text-sm">Degree Level *</Label>
              <Select value={selectedDegree} onValueChange={setSelectedDegree}>
                <SelectTrigger className="mt-2" data-testid="select-degree">
                  <SelectValue placeholder="Select Degree Level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bachelor">Bachelor's Degree</SelectItem>
                  <SelectItem value="master">Post Graduation (Master's)</SelectItem>
                  <SelectItem value="phd">PhD</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Course Selection */}
            <div>
              <Label className="text-foreground text-sm">Course *</Label>
              <Select 
                value={formData.course} 
                onValueChange={(value) => updateFormData({ course: value })}
                disabled={!selectedDegree}
              >
                <SelectTrigger className="mt-2" data-testid="select-course">
                  <SelectValue placeholder={selectedDegree ? "Select Course" : "Select Degree First"} />
                </SelectTrigger>
                <SelectContent>
                  {courses.map((course) => (
                    <SelectItem key={course.id} value={course.name}>
                      {course.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Graduation Year */}
            <div>
              <Label className="text-foreground text-sm">Graduation Year *</Label>
              <Select value={formData.year} onValueChange={(value) => updateFormData({ year: value })}>
                <SelectTrigger className="mt-2" data-testid="select-year">
                  <SelectValue placeholder="Graduation Year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2024">2024</SelectItem>
                  <SelectItem value="2025">2025</SelectItem>
                  <SelectItem value="2026">2026</SelectItem>
                  <SelectItem value="2027">2027</SelectItem>
                  <SelectItem value="2028">2028</SelectItem>
                  <SelectItem value="2029">2029</SelectItem>
                  <SelectItem value="2030">2030</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* Temporary Profile Creation Section */}
      {isBasicInfoComplete && !hasCreatedProfile && (
        <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <div className="flex items-center space-x-3 mb-4">
            <Shield className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100">Create Your Temporary Profile</h3>
          </div>
          <p className="text-sm text-blue-800 dark:text-blue-200 mb-4">
            Get a 4-digit tracking code to save your progress and track applications even before completing your full profile.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={handleCreateTempProfile}
              disabled={createTempProfileMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700 text-white"
              data-testid="button-create-temp-profile"
            >
              {createTempProfileMutation.isPending ? (
                "Creating Profile..."
              ) : (
                <>
                  <User className="mr-2 h-4 w-4" />
                  Create Temporary Profile
                </>
              )}
            </Button>
            <p className="text-xs text-blue-600 dark:text-blue-300 flex items-center">
              This allows you to track your application status and receive updates
            </p>
          </div>
        </div>
      )}

      {/* Temporary Profile Success Message */}
      {hasCreatedProfile && tempProfile && (
        <div className="mt-8">
          <Alert className="border-green-200 bg-green-50 dark:bg-green-900/20">
            <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
            <AlertDescription className="text-green-800 dark:text-green-200">
              <div className="font-semibold">Temporary Profile Created!</div>
              <div className="text-sm mt-1">
                Your tracking ID: <Badge variant="outline" className="ml-1 font-mono">{tempProfile.studentId.slice(0, 8).toUpperCase()}</Badge>
              </div>
              <div className="text-sm">
                Continue filling your profile to improve your chances of getting selected.
              </div>
            </AlertDescription>
          </Alert>
        </div>
      )}
      
      {/* Temporary Profile Details Dialog */}
      <Dialog open={showTempProfile} onOpenChange={setShowTempProfile}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Shield className="h-5 w-5 text-green-600" />
              <span>Profile Created Successfully!</span>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="font-semibold text-lg">Welcome, {tempProfile?.student.name}!</h3>
              <p className="text-sm text-muted-foreground">Your temporary profile has been created</p>
            </div>

            {tempProfile && (
              <div className="space-y-4">
                {/* Tracking ID */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center space-x-2">
                      <User className="h-4 w-4 text-blue-600" />
                      <span>Your Tracking ID</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <span className="font-mono text-sm font-semibold">
                        {tempProfile.studentId.slice(0, 8).toUpperCase()}
                      </span>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => copyToClipboard(tempProfile.studentId.slice(0, 8).toUpperCase())}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* 4-Digit Password */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Key className="h-4 w-4 text-orange-600" />
                        <span>Your 4-Digit Access Code</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleResetCode}
                        disabled={resetCodeMutation.isPending}
                        className="text-orange-600 hover:text-orange-700"
                        data-testid="button-reset-code"
                      >
                        <RefreshCw className={`h-3 w-3 ${resetCodeMutation.isPending ? 'animate-spin' : ''}`} />
                      </Button>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
                      <span className="font-mono text-2xl font-bold text-orange-700 dark:text-orange-300 tracking-wider">
                        {tempProfile.tempPassword}
                      </span>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => copyToClipboard(tempProfile.tempPassword)}
                        data-testid="button-copy-code"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="text-xs text-orange-600 dark:text-orange-400 mt-2 font-medium">
                      ⚠️ Save this code - you'll need it to track your applications!
                    </p>
                  </CardContent>
                </Card>

                <div className="text-center text-sm text-muted-foreground space-y-1">
                  <p>Use your Tracking ID and Access Code to:</p>
                  <ul className="text-xs space-y-1">
                    <li>• Track your application status</li>
                    <li>• Receive updates on offers</li>
                    <li>• Access your profile later</li>
                  </ul>
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-3">
                  <Button
                    onClick={handleShareProfile}
                    variant="outline"
                    className="flex-1"
                    data-testid="button-share-profile"
                  >
                    <Share2 className="mr-2 h-4 w-4" />
                    Share Profile
                  </Button>
                  <Button
                    onClick={() => setShowTempProfile(false)}
                    className="flex-1"
                    data-testid="button-continue-profile"
                  >
                    Continue Building
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
