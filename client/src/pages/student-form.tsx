import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Link } from "wouter";
import PersonalDetailsStep from "@/components/student-form/personal-details-step";
import SkillsSelectionStep from "@/components/student-form/skills-selection-step";
import AvailabilityStep from "@/components/student-form/availability-step";
import ProjectsStep from "@/components/student-form/projects-step";
import ResumeStep from "@/components/student-form/resume-step";
import WelcomePopup from "@/components/welcome-popup";
import { ChevronLeft, ChevronRight, Check, Compass } from "lucide-react";
import cognaviLogo from "@assets/cognavi horizontal logo_1756411320047.png";

export interface SkillWithProficiency {
  skillName: string;
  proficiencyLevel: 'beginner' | 'intermediate' | 'advanced';
}

export interface StudentFormData {
  // Personal details
  name: string;
  email: string;
  phone: string;
  university: string;
  degree: string;
  course: string;
  year: string;
  
  // Skills with proficiency levels
  technicalSkills: SkillWithProficiency[];
  softSkills: SkillWithProficiency[];
  
  // Availability
  startDate: string;
  specificStartDate: string;
  duration: string;
  preferredRoles: string[];
  
  // Internship Preferences
  internshipRoles: string[]; // Changed from single to multiple roles
  internshipMode: string;
  internshipDuration: string;
  stipendExpectation: string;
  stipendRange: string;
  workLocation: string[];
  
  // Portfolio
  videoIntro: string;
  psychometricResults: string;
  projects: Array<{
    title: string;
    description: string;
    link?: string;
    githubUrl?: string;
    liveUrl?: string;
    skillsUsed: string[];
    category: string;
    duration: string;
    teamSize: string;
    files?: File[];
  }>;
  
  // Resume
  resume?: File;
  
  // Terms agreement
  termsAgreed: boolean;
}

const initialFormData: StudentFormData = {
  name: '',
  email: '',
  phone: '',
  university: '',
  degree: '',
  course: '',
  year: '',
  technicalSkills: [],
  softSkills: [],
  startDate: '',
  specificStartDate: '',
  duration: '',
  preferredRoles: [],
  internshipRoles: [], // Initialize as empty array
  internshipMode: '',
  internshipDuration: '',
  stipendExpectation: '',
  stipendRange: '',
  workLocation: [],
  videoIntro: '',
  psychometricResults: '',
  projects: [],
  termsAgreed: false,
};

const steps = [
  { title: "Personal Information", component: PersonalDetailsStep },
  { title: "Technical & Soft Skills", component: SkillsSelectionStep },
  { title: "Availability & Preferences", component: AvailabilityStep },
  { title: "Projects & Portfolio", component: ProjectsStep },
  { title: "Resume & Submission", component: ResumeStep },
];

export default function StudentForm() {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<StudentFormData>(initialFormData);
  const [showWelcomePopup, setShowWelcomePopup] = useState(true);

  // Show welcome popup on first visit
  useEffect(() => {
    const hasSeenWelcome = localStorage.getItem('cognaviWelcomeSeen');
    if (!hasSeenWelcome) {
      setShowWelcomePopup(true);
    }
  }, []);

  const handleCloseWelcome = () => {
    setShowWelcomePopup(false);
    localStorage.setItem('cognaviWelcomeSeen', 'true');
  };

  const progress = ((currentStep + 1) / steps.length) * 100;
  const CurrentStepComponent = steps[currentStep].component;

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const updateFormData = (updates: Partial<StudentFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  const resetForm = () => {
    setFormData(initialFormData);
    setCurrentStep(0);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <Compass className="text-primary-foreground text-sm" />
              </div>
              <img src={cognaviLogo} alt="Cognavi" className="h-6" />
            </div>
            <div className="flex items-center space-x-6">
              <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">Pricing</a>
              <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">About us</a>
              <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">Contact us</a>
              <Link href="/student/login">
                <Button variant="outline" size="sm" data-testid="button-student-login">Student Login</Button>
              </Link>
              <Link href="/admin/login">
                <Button variant="ghost" size="sm" data-testid="button-admin-login">Admin</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Progress Header */}
          <Card className="p-6 mb-8">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-2xl font-bold text-foreground">Build Your Profile</h1>
              <div className="text-sm text-muted-foreground">Step {currentStep + 1} of {steps.length}</div>
            </div>
            <Progress value={progress} className="w-full" data-testid="progress-form" />
          </Card>

          {/* Form Container */}
          <Card>
            <div className="p-8">
              <CurrentStepComponent 
                formData={formData} 
                updateFormData={updateFormData}
                data-testid={`step-${currentStep + 1}`}
              />
            </div>

            {/* Navigation Buttons */}
            <div className="flex justify-between items-center p-8 border-t border-border">
              <Button
                variant="outline"
                onClick={handlePrevious}
                disabled={currentStep === 0}
                className={currentStep === 0 ? "invisible" : ""}
                data-testid="button-previous"
              >
                <ChevronLeft className="mr-2 h-4 w-4" />
                Previous
              </Button>

              {currentStep < steps.length - 1 ? (
                <Button 
                  onClick={handleNext}
                  className="ml-auto"
                  data-testid="button-next"
                >
                  Next
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <ResumeStep 
                  formData={formData} 
                  updateFormData={updateFormData} 
                  isSubmitStep={true}
                  onFormReset={resetForm}
                />
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Welcome Popup */}
      <WelcomePopup 
        isOpen={showWelcomePopup} 
        onClose={handleCloseWelcome} 
      />
    </div>
  );
}
