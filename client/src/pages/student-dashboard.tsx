import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useNotifications } from "@/hooks/useNotifications";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import UniversitySelect from "@/components/university-select";
import { useStudentAuth } from "@/hooks/useStudentAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { 
  User,
  LogOut, 
  Home,
  Briefcase,
  Search,
  Store,
  Clock,
  CheckCircle,
  Edit,
  Calendar,
  TrendingUp,
  ExternalLink,
  Bell,
  X,
  Video,
  Brain,
  Upload,
  Eye,
  MessageCircle,
  MessageSquare,
  Menu,
  Trophy,
  Award,
  Target,
  AlertTriangle,
  AlertCircle,
  Users,
  Star,
  Plus,
  Check
} from "lucide-react";
import cognaviLogo from "@assets/cognavi horizontal logo_1756411320047.png";
import MessagingPanel from "@/components/student/messaging-panel";
import { ProfilePhotoUploader } from "@/components/ProfilePhotoUploader";
import { ResumeUploader } from "@/components/ResumeUploader";
import type { Student } from "@shared/schema";

type ViewType = 'dashboard' | 'profile' | 'jobs' | 'store' | 'messages';

export default function StudentDashboard() {
  const [, setLocation] = useLocation();
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  const { student, isLoading, isAuthenticated } = useStudentAuth();
  const { toast } = useToast();
  const { requestPermission, sendNotification, permission } = useNotifications();

  // Check if profile is complete enough for dashboard access
  const isProfileComplete = student && 
    student.name && 
    student.email && 
    student.phone && 
    student.university &&
    student.emailVerified;

  const isProfileMinimumComplete = student && 
    student.emailVerified &&
    student.name &&
    student.email;
  const queryClient = useQueryClient();
  const [showUploadModal, setShowUploadModal] = useState<{type: 'video' | 'psychometric' | null, show: boolean}>({type: null, show: false});
  const [uploadUrl, setUploadUrl] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState<any>({});
  const [selectedDegree, setSelectedDegree] = useState('');
  const [skillSearchTerm, setSkillSearchTerm] = useState('');
  const [showSkillSuggestions, setShowSkillSuggestions] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingProject, setEditingProject] = useState<any>(null);
  const [projectFormData, setProjectFormData] = useState({
    title: '',
    description: '',
    skillsUsed: [] as string[],
    category: '',
    duration: '',
    teamSize: '',
    githubUrl: '',
    liveUrl: '',
    link: '',
    fileUrl: '',
    fileName: ''
  });

  // Fetch notifications and listen for new ones
  const { data: notifications = [] } = useQuery({
    queryKey: ["/api/student/notifications"],
    queryFn: async () => {
      const token = localStorage.getItem('studentToken');
      const response = await fetch('/api/student/notifications', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch notifications');
      }
      return response.json();
    },
    enabled: isAuthenticated,
  });

  // Fetch student ranking and stats
  const { data: rankingData } = useQuery({
    queryKey: ["/api/student/ranking"],
    queryFn: async () => {
      const token = localStorage.getItem('studentToken');
      const response = await fetch('/api/student/ranking', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch ranking data');
      }
      return response.json();
    },
    enabled: isAuthenticated,
  });

  // Fetch courses based on selected degree for edit form
  const { data: courses = [] } = useQuery<Array<{id: string, name: string, degree: string}>>({
    queryKey: ['/api/courses', ...(selectedDegree ? [`?degree=${selectedDegree}`] : [])],
    enabled: !!selectedDegree,
  });

  // Fetch skills for search functionality
  const { data: allSkills = [] } = useQuery<Array<{id: string, name: string, category: string}>>({
    queryKey: ['/api/skills'],
    enabled: showEditModal || showProjectModal,
  });

  // Fetch available roles for edit form
  const { data: availableRoles = [] } = useQuery<Array<{id: string, name: string, icon: string, description: string}>>({
    queryKey: ['/api/available-roles'],
    enabled: showEditModal,
  });

  // Mark notification as read
  const markReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const token = localStorage.getItem('studentToken');
      const response = await fetch(`/api/student/notifications/${notificationId}/read`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to mark notification as read');
      }
    },
    onSuccess: () => {
      toast({
        title: "Notification dismissed",
        description: "Message marked as read successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/student/notifications"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to mark notification as read.",
        variant: "destructive",
      });
    },
  });

  // Fetch assessment links
  const { data: assessmentLinks } = useQuery({
    queryKey: ["/api/student/assessment-links"],
    queryFn: async () => {
      const token = localStorage.getItem('studentToken');
      const response = await fetch('/api/student/assessment-links', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch assessment links');
      }
      return response.json();
    },
    enabled: isAuthenticated,
  });

  // Submit assessment completion
  const submitAssessmentMutation = useMutation({
    mutationFn: async ({ assessmentType, uploadUrl }: { assessmentType: 'video' | 'psychometric', uploadUrl: string }) => {
      const token = localStorage.getItem('studentToken');
      const response = await fetch('/api/student/assessment-complete', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ assessmentType, uploadUrl }),
      });
      if (!response.ok) {
        throw new Error('Failed to submit assessment completion');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/profile"] });
      setShowUploadModal({ type: null, show: false });
      toast({
        title: "Assessment Completed",
        description: "Your assessment has been recorded successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to record assessment completion.",
        variant: "destructive",
      });
    },
  });

  const handleUploadSubmit = () => {
    if (!uploadUrl.trim()) {
      toast({
        title: "Missing URL",
        description: "Please enter the URL/link to your completed assessment.",
        variant: "destructive",
      });
      return;
    }

    if (!showUploadModal.type) {
      return;
    }

    submitAssessmentMutation.mutate({
      assessmentType: showUploadModal.type,
      uploadUrl: uploadUrl.trim()
    });
  };

  // Check authentication
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Access Denied",
        description: "Please log in to access your dashboard.",
        variant: "destructive",
      });
      setLocation('/student/login');
    } else if (isAuthenticated && permission === 'default') {
      // Request notification permission for authenticated users
      setTimeout(() => {
        requestPermission();
      }, 2000); // Wait 2 seconds after login to request permission
    }
  }, [isLoading, isAuthenticated, setLocation, toast, permission, requestPermission]);

  // Check for profile completion
  useEffect(() => {
    if (!isLoading && isAuthenticated && student) {
      // If email is not verified, redirect to login for verification
      if (!student.emailVerified) {
        toast({
          title: "Email Verification Required",
          description: "Please verify your email address to continue using the dashboard.",
          variant: "destructive",
          duration: 8000,
        });
        setLocation('/student');
        return;
      }
      
      // If basic profile is incomplete, show completion reminder
      if (!isProfileMinimumComplete) {
        toast({
          title: "Profile Incomplete",
          description: "Complete your profile to unlock all dashboard features and improve your visibility to recruiters.",
          duration: 10000,
        });
      }
    }
  }, [isLoading, isAuthenticated, student, isProfileMinimumComplete, toast, setLocation]);

  // Listen for new notifications and display browser notifications
  useEffect(() => {
    if (notifications && notifications.length > 0 && permission === 'granted') {
      // Get the latest notification
      const latestNotification = notifications[0];
      
      // Check if this notification is new (you might want to store seen notifications)
      const seenNotifications = JSON.parse(localStorage.getItem('seenNotifications') || '[]');
      
      if (!seenNotifications.includes(latestNotification.id)) {
        // Send browser notification
        sendNotification(latestNotification.title, {
          body: latestNotification.message,
          icon: '/favicon.ico'
        });
        
        // Mark as seen
        seenNotifications.push(latestNotification.id);
        localStorage.setItem('seenNotifications', JSON.stringify(seenNotifications));
      }
    }
  }, [notifications, permission, sendNotification]);

  // Check internship readiness criteria
  const checkInternshipReadiness = (studentData: Student | undefined) => {
    if (!studentData) return { isReady: false, missingItems: [], completionPercentage: 0 };
    
    const missingItems: string[] = [];
    let completedItems = 0;
    const totalItems = 4;
    
    // 1. Signup completion - check if basic profile info is complete
    if (!studentData.name || !studentData.email || !studentData.phone || !studentData.university) {
      missingItems.push("Complete your basic profile information");
    } else {
      completedItems++;
    }
    
    // 2. Video resume uploaded
    if (!studentData.videoIntro) {
      missingItems.push("Upload your video resume");
    } else {
      completedItems++;
    }
    
    // 3. Psychometric assessment completed
    if (!studentData.psychometricResults) {
      missingItems.push("Complete the psychometric assessment");
    } else {
      completedItems++;
    }
    
    // 4. Professional photo uploaded
    if (!studentData.profilePhoto) {
      missingItems.push("Upload a professional profile photo");
    } else {
      completedItems++;
    }
    
    const completionPercentage = Math.round((completedItems / totalItems) * 100);
    
    return {
      isReady: missingItems.length === 0,
      missingItems,
      completionPercentage,
      completedItems,
      totalItems
    };
  };

  const readinessData = checkInternshipReadiness(student);
  
  // Calculate actual progress based on profile completion
  const getReadinessMessage = () => {
    if (readinessData.completionPercentage === 100) {
      return "Elite Talent Pool Ready! 🏆";
    } else if (readinessData.completionPercentage >= 75) {
      return "Almost There! 🔥";
    } else if (readinessData.completionPercentage >= 50) {
      return "Good Progress! 💪";
    } else if (readinessData.completionPercentage >= 25) {
      return "Getting Started! 🚀";
    } else {
      return "Just Beginning! ✨";
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('studentToken');
    localStorage.removeItem('studentData');
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out.",
    });
    setLocation('/');
  };

  const handleViewResume = async () => {
    if (!student?.resumeUrl) {
      toast({
        title: "No Resume",
        description: "No resume has been uploaded yet.",
      });
      return;
    }

    try {
      const token = localStorage.getItem('studentToken');
      const response = await fetch(`/api/student/resume/view`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load resume');
      }

      // Create blob from response
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      
      // Open in new tab
      window.open(url, '_blank');
      
      // Clean up the object URL after a short delay
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error('Error viewing resume:', error);
      toast({
        title: "Error",
        description: "Failed to load resume. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleEditProfile = () => {
    setEditFormData({
      name: student?.name || '',
      phone: student?.phone || '',
      university: student?.university || '',
      course: student?.course || '',
      year: student?.year || '',
      degree: student?.degree || '',
      hardSkills: student?.hardSkills || [],
      softSkills: student?.softSkills || [],
      internshipMode: student?.internshipMode || '',
      internshipDuration: student?.internshipDuration || '',
      startDate: student?.startDate || '',
      preferredRoles: student?.preferredRoles || [],
      achievements: student?.achievements || [],
      extracurriculars: student?.extracurriculars || [],
      languages: student?.languages || [],
    });
    setSelectedDegree(student?.degree || '');
    setShowEditModal(true);
  };

  const updateProfileMutation = useMutation({
    mutationFn: async (profileData: any) => {
      const token = localStorage.getItem('studentToken');
      const response = await fetch('/api/student/profile', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profileData),
      });
      if (!response.ok) {
        throw new Error('Failed to update profile');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/profile"] });
      setShowEditModal(false);
      toast({
        title: "Profile Updated",
        description: "Your profile has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleProfileSubmit = () => {
    const profileData = {
      ...editFormData,
      // Keep skills in their proper format (arrays with proficiency)
      hardSkills: editFormData.hardSkills || [],
      softSkills: editFormData.softSkills || [],
      // Keep preferred roles as array
      preferredRoles: editFormData.preferredRoles || [],
      achievements: editFormData.achievements || [],
      extracurriculars: editFormData.extracurriculars || [],
      languages: editFormData.languages || [],
    };
    updateProfileMutation.mutate(profileData);
  };

  // Project management handlers
  const addProjectMutation = useMutation({
    mutationFn: async (projectData: any) => {
      const token = localStorage.getItem('studentToken');
      const response = await fetch('/api/student/projects', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(projectData),
      });
      if (!response.ok) {
        throw new Error('Failed to add project');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/profile"] });
      setShowProjectModal(false);
      setProjectFormData({ 
        title: '', 
        description: '', 
        skillsUsed: [] as string[], 
        category: '',
        duration: '',
        teamSize: '',
        githubUrl: '',
        liveUrl: '',
        link: '', 
        fileUrl: '', 
        fileName: '' 
      });
      toast({
        title: "Project Added",
        description: "Your project has been added successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add project. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateProjectMutation = useMutation({
    mutationFn: async ({ projectId, projectData }: { projectId: string; projectData: any }) => {
      const token = localStorage.getItem('studentToken');
      const response = await fetch(`/api/student/projects/${projectId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(projectData),
      });
      if (!response.ok) {
        throw new Error('Failed to update project');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/profile"] });
      setShowProjectModal(false);
      setEditingProject(null);
      setProjectFormData({ 
        title: '', 
        description: '', 
        skillsUsed: [] as string[], 
        category: '',
        duration: '',
        teamSize: '',
        githubUrl: '',
        liveUrl: '',
        link: '', 
        fileUrl: '', 
        fileName: '' 
      });
      toast({
        title: "Project Updated",
        description: "Your project has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update project. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: async (projectId: string) => {
      const token = localStorage.getItem('studentToken');
      const response = await fetch(`/api/student/projects/${projectId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to delete project');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/profile"] });
      toast({
        title: "Project Deleted",
        description: "Your project has been deleted successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete project. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleEditProject = (project: any) => {
    setEditingProject(project);
    setProjectFormData({
      title: project.title || '',
      description: project.description || '',
      skillsUsed: Array.isArray(project.skillsUsed) 
        ? project.skillsUsed 
        : typeof project.skillsUsed === 'string' 
          ? project.skillsUsed.split(',').map((s: string) => s.trim()).filter(Boolean)
          : [],
      category: project.category || '',
      duration: project.duration || '',
      teamSize: project.teamSize || '',
      githubUrl: project.githubUrl || '',
      liveUrl: project.liveUrl || '',
      link: project.link || '',
      fileUrl: project.fileUrl || '',
      fileName: project.fileName || ''
    });
    setShowProjectModal(true);
  };

  const handleDeleteProject = (projectId: string) => {
    if (window.confirm('Are you sure you want to delete this project?')) {
      deleteProjectMutation.mutate(projectId);
    }
  };

  const handleProjectSubmit = () => {
    if (!projectFormData.title || !projectFormData.description) {
      toast({
        title: "Error",
        description: "Please fill in both title and description.",
        variant: "destructive",
      });
      return;
    }

    const projectData = {
      title: projectFormData.title,
      description: projectFormData.description,
      skillsUsed: Array.isArray(projectFormData.skillsUsed) 
        ? projectFormData.skillsUsed 
        : projectFormData.skillsUsed ? projectFormData.skillsUsed.split(',').map((s: string) => s.trim()).filter((s: string) => s.length > 0) : [],
      category: projectFormData.category,
      duration: projectFormData.duration,
      teamSize: projectFormData.teamSize,
      githubUrl: projectFormData.githubUrl,
      liveUrl: projectFormData.liveUrl,
      link: projectFormData.link || null,
      fileUrl: projectFormData.fileUrl || null,
      fileName: projectFormData.fileName || null
    };

    if (editingProject) {
      updateProjectMutation.mutate({ projectId: editingProject.id, projectData });
    } else {
      addProjectMutation.mutate(projectData);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground mt-2">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const sidebarItems = [
    { id: 'dashboard' as ViewType, label: 'Dashboard', icon: Home },
    { id: 'profile' as ViewType, label: 'My Profile', icon: User },
    { id: 'messages' as ViewType, label: 'Messages', icon: MessageSquare },
    { id: 'jobs' as ViewType, label: 'Browse Jobs', icon: Search },
    { id: 'store' as ViewType, label: 'App Store', icon: Store },
  ];

  const mockProjects = [
    {
      title: "Project Phoenix: E-commerce App Redesign",
      description: "A complete UI/UX overhaul of a legacy mobile shopping app, focusing on improving user flow and conversion rates.",
      color: "bg-primary"
    },
    {
      title: "UniConnect: Campus Social App",
      description: "Designed a new mobile application from the ground up, starting with user research and culminating in detailed wireframes.",
      color: "bg-purple-500"
    }
  ];

  const skills = [
    "Figma", "UI Design", "User Research", "Prototyping", "Wireframing", "HTML", "CSS"
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden" 
          onClick={() => setSidebarOpen(false)}
        />
      )}
      
      {/* Sidebar */}
      <div className={`fixed left-0 top-0 w-64 h-full bg-card border-r border-border z-50 transition-transform duration-300 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      } lg:translate-x-0`}>
        <div className="p-4 lg:p-6">
          <div className="flex items-center justify-between mb-6 lg:mb-8">
            <img src={cognaviLogo} alt="Cognavi" className="h-5 lg:h-6" />
            <Button 
              variant="ghost" 
              size="sm" 
              className="lg:hidden" 
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          <nav className="space-y-2">
            {sidebarItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentView(item.id);
                  setSidebarOpen(false); // Close mobile sidebar on selection
                }}
                className={`w-full flex items-center space-x-3 px-3 py-2 text-left transition-colors ${
                  currentView === item.id
                    ? 'bg-primary/10 text-primary border-r-2 border-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
                data-testid={`nav-${item.id}`}
              >
                <item.icon className="h-4 w-4" />
                <span className="text-sm lg:text-base">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="lg:ml-64 min-h-screen">
        {/* Header */}
        <header className="bg-card border-b border-border px-4 py-3 lg:px-8 lg:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {/* Mobile Menu Button */}
              <Button 
                variant="ghost" 
                size="sm" 
                className="lg:hidden" 
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </Button>
              
              <div>
                {currentView === 'dashboard' && (
                  <div>
                    <h1 className="text-lg lg:text-2xl font-bold text-foreground">Welcome, {student?.name || 'Student'}!</h1>
                    <p className="text-sm lg:text-base text-muted-foreground hidden sm:block">Your journey to a great career starts here.</p>
                  </div>
                )}
                {currentView === 'profile' && (
                  <h1 className="text-lg lg:text-2xl font-bold text-foreground">My Profile</h1>
                )}
                {currentView === 'messages' && (
                  <h1 className="text-lg lg:text-2xl font-bold text-foreground">Messages</h1>
                )}
                {currentView === 'jobs' && (
                  <h1 className="text-lg lg:text-2xl font-bold text-foreground">Browse Jobs</h1>
                )}
                {currentView === 'store' && (
                  <h1 className="text-lg lg:text-2xl font-bold text-foreground">App Store</h1>
                )}
              </div>
            </div>
            
            <div className="flex items-center space-x-2 lg:space-x-4">
              {currentView === 'dashboard' && (
                <div className="hidden md:flex items-center space-x-2 text-sm text-muted-foreground">
                  <span>My Focus:</span>
                  <select className="bg-background border border-border text-foreground px-2 py-1 text-xs lg:text-sm">
                    <option>Internships</option>
                    <option>Full-time</option>
                    <option>Part-time</option>
                  </select>
                </div>
              )}
              <div className="flex items-center space-x-1 lg:space-x-2">
                <span className="text-xs lg:text-sm text-muted-foreground hidden sm:inline">{student?.email}</span>
                <Button variant="ghost" size="sm" onClick={handleLogout} data-testid="button-logout">
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="p-4 lg:p-8">
          {currentView === 'dashboard' && (
            <div className="space-y-6">
              {/* Profile Completion Banner */}
              {!isProfileComplete && isAuthenticated && student && (
                <Card className="border-yellow-200 bg-yellow-50 dark:bg-yellow-900/20 dark:border-yellow-700">
                  <CardContent className="p-4">
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0">
                        <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                          Complete Your Profile to Unlock Full Access
                        </h3>
                        <p className="mt-1 text-sm text-yellow-700 dark:text-yellow-300">
                          Add missing information to improve your visibility to recruiters and access all features.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {!student?.phone && (
                            <Badge variant="outline" className="text-xs bg-white dark:bg-gray-800">
                              Phone number missing
                            </Badge>
                          )}
                          {!student?.university && (
                            <Badge variant="outline" className="text-xs bg-white dark:bg-gray-800">
                              University missing
                            </Badge>
                          )}
                          {!student?.course && (
                            <Badge variant="outline" className="text-xs bg-white dark:bg-gray-800">
                              Course missing
                            </Badge>
                          )}
                          {(!student?.hardSkills || student.hardSkills.length === 0) && (!student?.softSkills || student.softSkills.length === 0) && (
                            <Badge variant="outline" className="text-xs bg-white dark:bg-gray-800">
                              Skills missing
                            </Badge>
                          )}
                        </div>
                        <div className="mt-3">
                          <Button 
                            size="sm" 
                            className="bg-yellow-600 hover:bg-yellow-700 text-white"
                            onClick={() => setCurrentView('profile')}
                            data-testid="button-complete-profile"
                          >
                            Complete Profile
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Progress Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      Your Internship Readiness
                      <Badge variant="secondary">{readinessData.completionPercentage}%</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-muted-foreground mb-3">
                          {readinessData.isReady 
                            ? "🎉 Congratulations! You're fully qualified for the Elite Talent Pool!" 
                            : "You're on the right track! Complete the steps in your checklist to reach 100% and qualify for the Elite Talent Pool."
                          }
                        </p>
                        <Progress value={readinessData.completionPercentage} className="h-2 mb-4" />
                        <div className="text-xs text-muted-foreground mb-3">
                          {readinessData.completedItems}/{readinessData.totalItems} requirements completed
                        </div>
                      </div>

                      {/* Detailed Checklist */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-medium text-foreground">Internship Readiness Checklist:</h4>
                        <div className="space-y-2">
                          {/* Basic Profile Information */}
                          <div className="flex items-center space-x-3 text-sm">
                            {student?.name && student?.email && student?.phone && student?.university ? (
                              <div className="flex-shrink-0 w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                                <Check className="w-3 h-3 text-green-600" />
                              </div>
                            ) : (
                              <div className="flex-shrink-0 w-5 h-5 bg-red-100 rounded-full flex items-center justify-center">
                                <X className="w-3 h-3 text-red-600" />
                              </div>
                            )}
                            <span className={student?.name && student?.email && student?.phone && student?.university ? "text-green-700" : "text-red-700"}>
                              Complete basic profile information
                            </span>
                          </div>

                          {/* Video Resume */}
                          <div className="flex items-center space-x-3 text-sm">
                            {student?.videoIntro ? (
                              <div className="flex-shrink-0 w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                                <Check className="w-3 h-3 text-green-600" />
                              </div>
                            ) : (
                              <div className="flex-shrink-0 w-5 h-5 bg-red-100 rounded-full flex items-center justify-center">
                                <X className="w-3 h-3 text-red-600" />
                              </div>
                            )}
                            <span className={student?.videoIntro ? "text-green-700" : "text-red-700"}>
                              Upload your video resume
                            </span>
                          </div>

                          {/* Psychometric Assessment */}
                          <div className="flex items-center space-x-3 text-sm">
                            {student?.psychometricResults ? (
                              <div className="flex-shrink-0 w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                                <Check className="w-3 h-3 text-green-600" />
                              </div>
                            ) : (
                              <div className="flex-shrink-0 w-5 h-5 bg-red-100 rounded-full flex items-center justify-center">
                                <X className="w-3 h-3 text-red-600" />
                              </div>
                            )}
                            <span className={student?.psychometricResults ? "text-green-700" : "text-red-700"}>
                              Complete psychometric assessment
                            </span>
                          </div>

                          {/* Profile Photo */}
                          <div className="flex items-center space-x-3 text-sm">
                            {student?.profilePhoto ? (
                              <div className="flex-shrink-0 w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                                <Check className="w-3 h-3 text-green-600" />
                              </div>
                            ) : (
                              <div className="flex-shrink-0 w-5 h-5 bg-red-100 rounded-full flex items-center justify-center">
                                <X className="w-3 h-3 text-red-600" />
                              </div>
                            )}
                            <span className={student?.profilePhoto ? "text-green-700" : "text-red-700"}>
                              Upload a professional profile photo
                            </span>
                          </div>
                        </div>

                        {/* Missing Items Summary */}
                        {readinessData.missingItems.length > 0 && (
                          <div className="mt-4 p-3 bg-orange-50 rounded-lg border border-orange-200">
                            <div className="flex items-center space-x-2 mb-2">
                              <AlertCircle className="w-4 h-4 text-orange-600" />
                              <span className="text-sm font-medium text-orange-800">
                                Next Steps to Complete:
                              </span>
                            </div>
                            <ul className="text-xs text-orange-700 space-y-1">
                              {readinessData.missingItems.map((item, index) => (
                                <li key={index} className="flex items-start space-x-1">
                                  <span>•</span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Success Message */}
                        {readinessData.isReady && (
                          <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                            <div className="flex items-center space-x-2">
                              <Trophy className="w-4 h-4 text-green-600" />
                              <span className="text-sm font-medium text-green-800">
                                🎉 You're Elite Talent Pool Ready!
                              </span>
                            </div>
                            <p className="text-xs text-green-700 mt-1">
                              You've completed all requirements and are now eligible for premium internship opportunities.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Application Status Card */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      Application Status
                      <Badge 
                        className={
                          student?.status === 'invited' ? 'bg-blue-500/10 text-blue-600' :
                          student?.status === 'applied' ? 'bg-green-500/10 text-green-600' :
                          student?.status === 'under_review' ? 'bg-yellow-500/10 text-yellow-600' :
                          student?.status === 'accepted' ? 'bg-emerald-500/10 text-emerald-600' :
                          student?.status === 'live' ? 'bg-purple-500/10 text-purple-600' :
                          student?.status === 'review_required' ? 'bg-red-500/10 text-red-600' :
                          'bg-gray-500/10 text-gray-600'
                        }
                      >
                        {student?.status === 'invited' ? 'Invited' :
                         student?.status === 'applied' ? 'Applied' :
                         student?.status === 'under_review' ? 'Under Review' :
                         student?.status === 'accepted' ? 'Accepted' :
                         student?.status === 'live' ? 'Live' :
                         student?.status === 'review_required' ? 'Review Required' :
                         student?.status || 'Draft'}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm text-muted-foreground">
                        {student?.status === 'invited' ? 'Welcome! You\'ve been invited to join our program. Complete your profile to apply.' :
                         student?.status === 'applied' ? 'Your application has been submitted and is being processed.' :
                         student?.status === 'under_review' ? 'Our team is currently reviewing your application. We\'ll update you soon!' :
                         student?.status === 'accepted' ? 'Congratulations! Your application has been accepted.' :
                         student?.status === 'live' ? 'You\'re now part of our active program. Great work!' :
                         student?.status === 'review_required' ? 'Additional information is needed for your application.' :
                         'Complete your profile to submit your application.'}
                      </p>
                      {student?.appliedAt && (
                        <p className="text-xs text-muted-foreground">
                          Applied: {new Date(student.appliedAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>

              </div>

              {/* Qualification Status Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Award className="h-5 w-5 text-yellow-500" />
                    <span>Qualification Status</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* Profile Completion */}
                    <div className="p-4 bg-muted/30 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Profile Completion</span>
                        <Badge variant="secondary">{student?.profileCompletionScore || 0}%</Badge>
                      </div>
                      <Progress value={student?.profileCompletionScore || 0} className="h-2" />
                      <p className="text-xs text-muted-foreground mt-1">
                        {(student?.profileCompletionScore || 0) >= 90 ? 'Elite level achieved!' :
                         (student?.profileCompletionScore || 0) >= 80 ? 'Almost there!' :
                         (student?.profileCompletionScore || 0) >= 60 ? 'Good progress' :
                         'Keep building your profile'}
                      </p>
                    </div>

                    {/* Qualification Status */}
                    <div className={`p-4 rounded-lg ${
                      student?.isQualified 
                        ? 'bg-green-50 border border-green-200 dark:bg-green-950 dark:border-green-800' 
                        : 'bg-orange-50 border border-orange-200 dark:bg-orange-950 dark:border-orange-800'
                    }`}>
                      <div className="flex items-center space-x-2 mb-2">
                        {student?.isQualified ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-orange-500" />
                        )}
                        <span className="text-sm font-medium">Internship Program</span>
                      </div>
                      <div className={`text-lg font-bold ${
                        student?.isQualified ? 'text-green-600' : 'text-orange-600'
                      }`}>
                        {student?.isQualified ? 'Qualified' : 'Not Qualified'}
                      </div>
                      {student?.qualificationScore !== undefined && (
                        <p className="text-xs text-muted-foreground">Score: {student.qualificationScore}/100</p>
                      )}
                    </div>

                    {/* Badges & Unlocks */}
                    <div className="p-4 bg-muted/30 rounded-lg">
                      <div className="mb-3">
                        <span className="text-sm font-medium">Badges Earned</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {student?.badges?.length ? (
                            student.badges.map((badge: string, index: number) => (
                              <Badge key={index} variant="secondary" className="text-xs">
                                {badge === 'elite_pool' ? '🏆 Elite Pool' :
                                 badge === 'verified_profile' ? '✅ Verified' :
                                 badge}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-xs text-muted-foreground">No badges yet</span>
                          )}
                        </div>
                      </div>
                      <div>
                        <span className="text-sm font-medium">Features Unlocked</span>
                        <div className="mt-1 space-y-1">
                          {student?.profileUnlocks?.length ? (
                            student.profileUnlocks.map((unlock: string, index: number) => (
                              <div key={index} className="flex items-center space-x-1">
                                <CheckCircle className="h-3 w-3 text-green-500" />
                                <span className="text-xs">
                                  {unlock === 'recruiter_visible' ? 'Recruiter Visibility' :
                                   unlock === 'assessment_eligible' ? 'Assessment Eligible' :
                                   unlock === 'priority_matching' ? 'Priority Matching' :
                                   unlock}
                                </span>
                              </div>
                            ))
                          ) : (
                            <span className="text-xs text-muted-foreground">Complete profile to unlock features</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Student Ranking and Stats Section */}
              {rankingData && (
                <Card className="lg:col-span-2 relative">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Trophy className="h-5 w-5 text-yellow-500" />
                      <span>Your Application Status & Ranking</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className={readinessData.isReady || ['under_review', 'accepted', 'live'].includes(student?.status || '') ? '' : 'blur-sm pointer-events-none'}>
                    {/* Internship Readiness Overlay */}
                    {!readinessData.isReady && !['under_review', 'accepted', 'live'].includes(student?.status || '') && (
                      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-10 flex items-center justify-center">
                        <Card className="max-w-md mx-4">
                          <CardHeader>
                            <CardTitle className="flex items-center space-x-2 text-orange-600">
                              <Clock className="h-5 w-5" />
                              <span>Complete Internship Readiness Requirements</span>
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <p className="text-sm text-muted-foreground mb-4">
                              Your ranking and detailed status will be available once you complete all requirements:
                            </p>
                            <ul className="space-y-2">
                              {readinessData.missingItems.map((item, index) => (
                                <li key={index} className="flex items-center space-x-2 text-sm">
                                  <div className="h-2 w-2 bg-orange-500 rounded-full flex-shrink-0" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                              <p className="text-xs text-blue-700 dark:text-blue-300">
                                💡 Complete these requirements to unlock your full application status and ranking details!
                              </p>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
                      {/* Global Stats */}
                      <div className="bg-muted/30 p-4 rounded-lg">
                        <div className="flex items-center space-x-2 mb-2">
                          <Users className="h-4 w-4 text-blue-500" />
                          <span className="text-sm font-medium">Total Applications</span>
                        </div>
                        <div className="text-2xl font-bold">{rankingData.globalStats.totalApplications.toLocaleString()}</div>
                        <p className="text-xs text-muted-foreground">Students applied</p>
                      </div>
                      
                      <div className="bg-muted/30 p-4 rounded-lg">
                        <div className="flex items-center space-x-2 mb-2">
                          <Award className="h-4 w-4 text-green-500" />
                          <span className="text-sm font-medium">Qualified</span>
                        </div>
                        <div className="text-2xl font-bold text-green-600">{rankingData.globalStats.qualifiedStudents}</div>
                        <p className="text-xs text-muted-foreground">{rankingData.globalStats.qualificationRate}% qualification rate</p>
                      </div>
                      
                      {/* Student's Overall Status */}
                      <div className={`p-4 rounded-lg ${
                        rankingData.student.isQualified 
                          ? 'bg-green-50 border border-green-200 dark:bg-green-950 dark:border-green-800' 
                          : 'bg-orange-50 border border-orange-200 dark:bg-orange-950 dark:border-orange-800'
                      }`}>
                        <div className="flex items-center space-x-2 mb-2">
                          {rankingData.student.isQualified ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 text-orange-500" />
                          )}
                          <span className="text-sm font-medium">Your Status</span>
                        </div>
                        <div className={`text-lg font-bold ${
                          rankingData.student.isQualified ? 'text-green-600' : 'text-orange-600'
                        }`}>
                          {rankingData.student.isQualified ? 'Qualified' : 'Not Qualified'}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Score: {rankingData.student.qualificationScore || 0}/100
                        </p>
                      </div>
                      
                      {/* Student's Rank */}
                      <div className="bg-muted/30 p-4 rounded-lg">
                        <div className="flex items-center space-x-2 mb-2">
                          <Target className="h-4 w-4 text-purple-500" />
                          <span className="text-sm font-medium">Your Rank</span>
                        </div>
                        <div className="text-2xl font-bold">
                          {rankingData.student.overallRank ? `#${rankingData.student.overallRank}` : 'Unranked'}
                        </div>
                        <p className="text-xs text-muted-foreground">Overall ranking</p>
                      </div>
                    </div>
                    
                    {/* Position Rankings */}
                    {rankingData.student.positionRankings && rankingData.student.positionRankings.length > 0 && (
                      <div className="mt-6">
                        <h4 className="font-medium mb-3 flex items-center space-x-2">
                          <Star className="h-4 w-4 text-yellow-500" />
                          <span>Position-Specific Rankings</span>
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {rankingData.student.positionRankings.map((position: any, index: number) => (
                            <div key={index} className={`p-3 rounded-lg border ${
                              position.isTopHundred 
                                ? 'bg-yellow-50 border-yellow-200 dark:bg-yellow-950 dark:border-yellow-800'
                                : 'bg-muted/20 border-border'
                            }`}>
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">{position.position}</span>
                                {position.isTopHundred && (
                                  <Badge variant="secondary" className="text-xs bg-yellow-500 text-white">
                                    Top 100
                                  </Badge>
                                )}
                              </div>
                              <div className="text-lg font-bold mt-1">#{position.rank}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Improvement Areas */}
                    {!rankingData.student.isQualified && rankingData.student.improvementAreas && rankingData.student.improvementAreas.length > 0 && (
                      <div className="mt-6">
                        <h4 className="font-medium mb-3 flex items-center space-x-2">
                          <TrendingUp className="h-4 w-4 text-blue-500" />
                          <span>Areas for Improvement</span>
                        </h4>
                        <p className="text-sm text-muted-foreground mb-4">
                          Work on these areas to qualify for our internship program in future applications:
                        </p>
                        <div className="space-y-3">
                          {rankingData.student.improvementAreas.map((area: any, index: number) => (
                            <div key={index} className={`p-3 rounded-lg border-l-4 ${
                              area.priority === 'high' ? 'border-l-red-500 bg-red-50 dark:bg-red-950' :
                              area.priority === 'medium' ? 'border-l-orange-500 bg-orange-50 dark:bg-orange-950' :
                              'border-l-blue-500 bg-blue-50 dark:bg-blue-950'
                            }`}>
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center space-x-2">
                                    <span className="font-medium text-sm">{area.area}</span>
                                    <Badge variant="outline" className="text-xs">
                                      {area.category.replace('_', ' ')}
                                    </Badge>
                                  </div>
                                  <p className="text-sm text-muted-foreground mt-1">{area.description}</p>
                                </div>
                                <Badge variant={area.priority === 'high' ? 'destructive' : area.priority === 'medium' ? 'default' : 'secondary'} className="text-xs">
                                  {area.priority}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                          <p className="text-sm text-blue-800 dark:text-blue-200">
                            💡 <strong>Pro Tip:</strong> Focus on high-priority items first, then work through medium and low priority areas. You can reapply once you've improved these areas!
                          </p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
              
              {/* Interview Requests */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>New Interview Requests</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-muted">
                        <div>
                          <h4 className="font-medium">Software Development Intern</h4>
                          <p className="text-sm text-muted-foreground">at Innovate Labs • Remote</p>
                        </div>
                        <Button size="sm" data-testid="button-respond">
                          Respond
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Your Readiness Checklist & Assessments</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center space-x-3">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-sm">Complete Basic Profile</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-sm">Add 3+ Vetted Projects</span>
                      </div>

                      {/* Professional Photo Upload */}
                      <div className="py-3">
                        <ProfilePhotoUploader 
                          currentPhotoUrl={student?.profilePhoto}
                          onPhotoUpdated={() => {
                            queryClient.invalidateQueries({ queryKey: ["/api/student/profile"] });
                          }}
                        />
                      </div>

                      {/* Resume Upload */}
                      <div className="py-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">Resume</span>
                          {student?.resumeUrl && (
                            <Badge variant="secondary" className="text-xs">Uploaded</Badge>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <ResumeUploader 
                            currentResumeUrl={student?.resumeUrl}
                            onResumeUpdated={() => {
                              queryClient.invalidateQueries({ queryKey: ["/api/student/profile"] });
                            }}
                          />
                          {student?.resumeUrl && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleViewResume}
                              className="gap-2"
                              data-testid="button-view-resume"
                            >
                              <Eye className="w-4 h-4" />
                              View
                            </Button>
                          )}
                        </div>
                      </div>
                      
                      {/* Video Resume Assessment */}
                      <div className="p-3 border border-border bg-muted/20">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            {student?.videoIntro ? (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            ) : (
                              <div className="w-4 h-4 border border-primary text-primary flex items-center justify-center text-xs font-bold">2</div>
                            )}
                            <span className="text-sm font-medium flex items-center space-x-2">
                              <Video className="h-4 w-4" />
                              <span>Video Resume</span>
                            </span>
                          </div>
                          {student?.videoIntro && (
                            <Badge variant="secondary" className="text-xs">Completed</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mb-3">
                          Record a 2-3 minute video introducing yourself. After submission, our team will review and approve it.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Button 
                            size="sm" 
                            onClick={() => window.open(`https://students.cognavi.com/top-intern-student/video-resume?email=${student?.email}`, '_blank')}
                            data-testid="button-video-resume"
                            className="flex items-center space-x-2 text-xs lg:text-sm"
                          >
                            <Video className="h-4 w-4" />
                            <span className="hidden sm:inline">{student?.videoIntro ? 'Retake Video' : 'Take Video'}</span>
                            <span className="sm:hidden">{student?.videoIntro ? 'Retake' : 'Take'}</span>
                            <ExternalLink className="h-3 w-3" />
                          </Button>
                          {student?.videoIntro && (
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => window.open(student.videoIntro!, '_blank')}
                              data-testid="button-view-video"
                              className="flex items-center space-x-1 text-xs lg:text-sm"
                            >
                              <Eye className="h-3 w-3" />
                              <span>View</span>
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Psychometric Assessment */}
                      <div className="p-3 border border-border bg-muted/20">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            {student?.psychometricResults ? (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            ) : (
                              <div className="w-4 h-4 border border-primary text-primary flex items-center justify-center text-xs font-bold">3</div>
                            )}
                            <span className="text-sm font-medium flex items-center space-x-2">
                              <Brain className="h-4 w-4" />
                              <span>Psychometric Assessment</span>
                            </span>
                          </div>
                          {student?.psychometricResults && (
                            <Badge variant="secondary" className="text-xs">Completed</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mb-3">Complete skills and personality assessment</p>
                        <div className="flex flex-wrap gap-2">
                          <Button 
                            size="sm" 
                            onClick={() => window.open(`https://students.cognavi.com/top-intern-student/culture-fit?email=${student?.email}`, '_blank')}
                            data-testid="button-psychometric-test"
                            className="flex items-center space-x-2 text-xs lg:text-sm"
                          >
                            <Brain className="h-4 w-4" />
                            <span className="hidden sm:inline">Take Assessment</span>
                            <span className="sm:hidden">Take</span>
                            <ExternalLink className="h-3 w-3" />
                          </Button>
                          {student?.psychometricResults && (
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => window.open(student.psychometricResults!, '_blank')}
                              data-testid="button-view-psychometric"
                              className="flex items-center space-x-1 text-xs lg:text-sm"
                            >
                              <Eye className="h-3 w-3" />
                              <span className="hidden sm:inline">View Results</span>
                              <span className="sm:hidden">View</span>
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Notifications */}
                {notifications.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <Bell className="h-5 w-5" />
                        <span>Messages from Cognavi Team</span>
                        {notifications.filter((n: any) => !n.isRead).length > 0 && (
                          <Badge variant="destructive" className="text-xs">
                            {notifications.filter((n: any) => !n.isRead).length} new
                          </Badge>
                        )}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {notifications.slice(0, 3).map((notification: any) => (
                        <div 
                          key={notification.id} 
                          className={`p-4 border border-border bg-muted/30 relative ${
                            !notification.isRead ? 'bg-primary/5 border-primary/20' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                <h4 className="font-medium text-sm">{notification.title}</h4>
                                {!notification.isRead && (
                                  <div className="w-2 h-2 bg-primary rounded-full" />
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground">{notification.message}</p>
                              <p className="text-xs text-muted-foreground mt-2">
                                {new Date(notification.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            {!notification.isRead && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => markReadMutation.mutate(notification.id)}
                                className="h-6 w-6 p-0"
                                data-testid={`button-mark-read-${notification.id}`}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                      {notifications.length > 3 && (
                        <p className="text-sm text-muted-foreground text-center">
                          And {notifications.length - 3} more messages...
                        </p>
                      )}
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Preparation Tools */}
              <Card>
                <CardHeader>
                  <CardTitle>Preparation Tools</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    Visit the App Store to access tools like the AI Resume Reviewer and Mock Interview Simulator to get fully prepared.
                  </p>
                  <Button variant="outline" className="flex items-center space-x-2" onClick={() => setCurrentView('store')}>
                    <span>Go to App Store</span>
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {currentView === 'profile' && (
            <div className="space-y-6">
              {/* Profile Header */}
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-20 h-20 bg-primary text-primary-foreground flex items-center justify-center text-2xl font-bold">
                        {student?.name?.charAt(0) || student?.email?.charAt(0) || 'S'}
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-foreground">{student?.name || student?.email || 'Student'}</h2>
                        <p className="text-muted-foreground">
                          {student?.course && student?.university ? 
                            `${student.course} from ${student.university}` : 
                            student?.university ? 
                              `Student at ${student.university}` :
                              student?.degree ?
                                `Pursuing ${student.degree}` :
                                'Education details not specified'
                          }
                        </p>
                        <div className="flex items-center space-x-2 mt-2">
                          <Badge variant="outline" className="text-primary">Open to Internship Offers</Badge>
                          <Badge variant="outline" className="text-primary">Elite Talent Pool</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={handleEditProfile}
                        data-testid="button-edit-profile"
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Profile
                      </Button>
                      {student?.resumeUrl && (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={handleViewResume}
                          data-testid="button-view-resume"
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          View Resume
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Profile Sections */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column */}
                <div className="lg:col-span-1 space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Profile Sections</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <button className="w-full text-left px-3 py-2 text-muted-foreground hover:bg-muted/50 transition-colors flex items-center justify-between">
                        <span>Proof of Work: Projects</span>
                        {student?.projects && student.projects.length > 0 && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                      </button>
                      <button className="w-full text-left px-3 py-2 text-muted-foreground hover:bg-muted/50 transition-colors flex items-center justify-between">
                        <span>Skills & Expertise</span>
                        {((student?.hardSkills && student.hardSkills.length > 0) || (student?.softSkills && student.softSkills.length > 0)) && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                      </button>
                      <button className="w-full text-left px-3 py-2 text-muted-foreground hover:bg-muted/50 transition-colors flex items-center justify-between">
                        <span>Experience & Education</span>
                        {(student?.university && student?.course && student?.year) && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                      </button>
                      <button className="w-full text-left px-3 py-2 text-muted-foreground hover:bg-muted/50 transition-colors flex items-center justify-between">
                        <span>Achievements</span>
                        {student?.achievements && student.achievements.length > 0 && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                      </button>
                      <button className="w-full text-left px-3 py-2 text-muted-foreground hover:bg-muted/50 transition-colors flex items-center justify-between">
                        <span>Extracurriculars</span>
                        {student?.extracurriculars && student.extracurriculars.length > 0 && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                      </button>
                      <button className="w-full text-left px-3 py-2 text-muted-foreground hover:bg-muted/50 transition-colors flex items-center justify-between">
                        <span>Languages Known</span>
                        {student?.languages && student.languages.length > 0 && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                      </button>
                      <button className="w-full text-left px-3 py-2 text-muted-foreground hover:bg-muted/50 transition-colors flex items-center justify-between">
                        <span>Credentials</span>
                        {(student?.resumeUrl || student?.profilePhotoUrl) && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                      </button>
                    </CardContent>
                  </Card>
                </div>

                {/* Right Column */}
                <div className="lg:col-span-2 space-y-6">

                  {/* Projects */}
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle>Proof of Work: Projects</CardTitle>
                        <Button 
                          size="sm" 
                          onClick={() => setShowProjectModal(true)}
                          data-testid="button-add-project"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add Project
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {student?.projects && student.projects.length > 0 ? 
                        student.projects.map((project: any, index: number) => (
                          <div key={project.id || index} className="flex space-x-4 p-4 border rounded-lg">
                            <div className="w-12 h-12 bg-primary text-white flex items-center justify-center font-bold rounded">
                              {index + 1}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <h4 className="font-medium">{project.title}</h4>
                                  <p className="text-sm text-muted-foreground mt-1">{project.description}</p>
                                  {project.skillsUsed && project.skillsUsed.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-2">
                                      {project.skillsUsed.slice(0, 5).map((skill: string, skillIndex: number) => (
                                        <Badge key={skillIndex} variant="secondary" className="text-xs">
                                          {skill}
                                        </Badge>
                                      ))}
                                      {project.skillsUsed.length > 5 && (
                                        <Badge variant="outline" className="text-xs">
                                          +{project.skillsUsed.length - 5} more
                                        </Badge>
                                      )}
                                    </div>
                                  )}
                                  <div className="flex items-center space-x-4 mt-2">
                                    {project.link && (
                                      <Button variant="link" className="p-0 h-auto text-primary" asChild>
                                        <a href={project.link} target="_blank" rel="noopener noreferrer">
                                          <ExternalLink className="h-3 w-3 mr-1" />
                                          View Project
                                        </a>
                                      </Button>
                                    )}
                                    {project.fileUrl && (
                                      <Button variant="link" className="p-0 h-auto text-primary" asChild>
                                        <a href={project.fileUrl} target="_blank" rel="noopener noreferrer">
                                          View File
                                        </a>
                                      </Button>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <Button 
                                    variant="ghost" 
                                    size="sm"
                                    onClick={() => handleEditProject(project)}
                                    data-testid={`button-edit-project-${index}`}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button 
                                    variant="ghost" 
                                    size="sm"
                                    onClick={() => handleDeleteProject(project.id)}
                                    data-testid={`button-delete-project-${index}`}
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )) : (
                        <div className="text-center py-8 text-muted-foreground">
                          <Briefcase className="h-12 w-12 mx-auto mb-3 opacity-50" />
                          <p className="text-lg font-medium mb-2">No projects added yet</p>
                          <p className="text-sm mb-4">Showcase your work by adding projects that demonstrate your skills</p>
                          <Button onClick={() => setShowProjectModal(true)}>
                            <Plus className="h-4 w-4 mr-2" />
                            Add Your First Project
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Skills */}
                  <Card>
                    <CardHeader>
                        <CardTitle>Skills & Expertise</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {/* Technical Skills */}
                        {student?.hardSkills && student.hardSkills.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium text-muted-foreground mb-2">Technical Skills</h4>
                            <div className="flex flex-wrap gap-2">
                              {student.hardSkills.map((skill: any, index: number) => (
                                <div key={index} className="flex items-center gap-1">
                                  <Badge variant="secondary">{skill.skillName}</Badge>
                                  <Badge variant="outline" className="text-xs">
                                    {skill.proficiency === 'know_about' ? 'Beginner' : 
                                     skill.proficiency === 'can_use' ? 'Intermediate' : 'Advanced'}
                                  </Badge>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {/* Soft Skills */}
                        {student?.softSkills && student.softSkills.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium text-muted-foreground mb-2">Soft Skills</h4>
                            <div className="flex flex-wrap gap-2">
                              {student.softSkills.map((skill: any, index: number) => (
                                <div key={index} className="flex items-center gap-1">
                                  <Badge variant="secondary" className="bg-purple-50 text-purple-700">{skill.skillName}</Badge>
                                  <Badge variant="outline" className="text-xs">
                                    {skill.proficiency === 'know_about' ? 'Beginner' : 
                                     skill.proficiency === 'can_use' ? 'Intermediate' : 'Advanced'}
                                  </Badge>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {/* No skills message */}
                        {(!student?.hardSkills?.length && !student?.softSkills?.length) && (
                          <div className="text-center py-6 text-muted-foreground">
                            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                              <span className="text-2xl">🎯</span>
                            </div>
                            <p className="text-lg font-medium mb-2">No skills listed yet</p>
                            <p className="text-sm">Skills can be added during the application process</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Experience & Education */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Experience & Education</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div>
                          <h4 className="font-medium text-foreground">Education</h4>
                          <div className="mt-2 space-y-1">
                            {student?.course && (
                              <p className="text-sm">
                                <span className="font-medium">Course:</span> {student.course}
                              </p>
                            )}
                            {student?.university && (
                              <p className="text-sm">
                                <span className="font-medium">University:</span> {student.university}
                              </p>
                            )}
                            {student?.degree && (
                              <p className="text-sm">
                                <span className="font-medium">Degree:</span> {student.degree}
                              </p>
                            )}
                            {student?.year && (
                              <p className="text-sm">
                                <span className="font-medium">Graduation Year:</span> {student.year}
                              </p>
                            )}
                            {!student?.course && !student?.university && !student?.degree && !student?.year && (
                              <p className="text-sm text-muted-foreground italic">No education details added yet</p>
                            )}
                          </div>
                        </div>
                        
                        {/* Contact Information */}
                        <div>
                          <h4 className="font-medium text-foreground">Contact</h4>
                          <div className="mt-2 space-y-1">
                            {student?.email && (
                              <p className="text-sm">
                                <span className="font-medium">Email:</span> {student.email}
                              </p>
                            )}
                            {student?.phone && (
                              <p className="text-sm">
                                <span className="font-medium">Phone:</span> {student.phone}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Internship Preferences */}
                        {(student?.internshipMode || student?.internshipDuration || student?.startDate) && (
                          <div>
                            <h4 className="font-medium text-foreground">Internship Preferences</h4>
                            <div className="mt-2 space-y-1">
                              {student?.internshipMode && (
                                <p className="text-sm">
                                  <span className="font-medium">Mode:</span> {student.internshipMode === 'remote' ? 'Remote' : student.internshipMode === 'hybrid' ? 'Hybrid' : 'On-site'}
                                </p>
                              )}
                              {student?.internshipDuration && (
                                <p className="text-sm">
                                  <span className="font-medium">Duration:</span> {student.internshipDuration.replace(/_/g, '-')}
                                </p>
                              )}
                              {student?.startDate && (
                                <p className="text-sm">
                                  <span className="font-medium">Start Date:</span> {student.startDate === 'immediate' ? 'Immediate' : student.startDate}
                                </p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Achievements */}
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle>Achievements</CardTitle>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={handleEditProfile}
                          data-testid="button-edit-achievements"
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {student?.achievements && student.achievements.length > 0 ? (
                        student.achievements.map((achievement: any, index: number) => (
                          <div key={index} className="border-l-4 border-primary pl-4">
                            <div className="flex items-start justify-between">
                              <div>
                                <h4 className="font-medium">{achievement.title}</h4>
                                <p className="text-sm text-muted-foreground capitalize">{achievement.type}</p>
                                <p className="text-sm mt-1">{achievement.description}</p>
                                {achievement.organization && (
                                  <p className="text-xs text-muted-foreground mt-1">{achievement.organization}</p>
                                )}
                              </div>
                              {achievement.date && (
                                <Badge variant="outline" className="text-xs">
                                  {achievement.date}
                                </Badge>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-6 text-muted-foreground">
                          <Award className="h-12 w-12 mx-auto mb-2 opacity-50" />
                          <p>Showcase your awards, competitions, and achievements</p>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="mt-2"
                            onClick={handleEditProfile}
                          >
                            Add Achievements
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Extracurriculars */}
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle>Extracurricular Activities</CardTitle>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={handleEditProfile}
                          data-testid="button-edit-extracurriculars"
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {student?.extracurriculars && student.extracurriculars.length > 0 ? (
                        student.extracurriculars.map((activity: any, index: number) => (
                          <div key={index} className="border-l-4 border-green-500 pl-4">
                            <div className="flex items-start justify-between">
                              <div>
                                <h4 className="font-medium">{activity.name}</h4>
                                {activity.role && (
                                  <p className="text-sm text-primary font-medium">{activity.role}</p>
                                )}
                                <p className="text-sm text-muted-foreground capitalize">{activity.type}</p>
                                <p className="text-sm mt-1">{activity.description}</p>
                                {activity.organization && (
                                  <p className="text-xs text-muted-foreground mt-1">{activity.organization}</p>
                                )}
                              </div>
                              <div className="text-right">
                                {activity.startDate && (
                                  <Badge variant="outline" className="text-xs mb-1">
                                    {activity.startDate} - {activity.endDate || 'Present'}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-6 text-muted-foreground">
                          <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                          <p>Add your clubs, volunteering, leadership roles, and sports activities</p>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="mt-2"
                            onClick={handleEditProfile}
                          >
                            Add Activities
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Languages */}
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle>Languages Known</CardTitle>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={handleEditProfile}
                          data-testid="button-edit-languages"
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {student?.languages && student.languages.length > 0 ? (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          {student.languages.map((lang: any, index: number) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                              <span className="font-medium">{lang.language}</span>
                              <Badge 
                                variant="secondary" 
                                className={`text-xs ${
                                  lang.proficiency === 'native' ? 'bg-green-100 text-green-700' :
                                  lang.proficiency === 'advanced' ? 'bg-blue-100 text-blue-700' :
                                  lang.proficiency === 'intermediate' ? 'bg-yellow-100 text-yellow-700' :
                                  'bg-gray-100 text-gray-700'
                                }`}
                              >
                                {lang.proficiency}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-6 text-muted-foreground">
                          <MessageCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                          <p>Add the languages you can speak and your proficiency level</p>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="mt-2"
                            onClick={handleEditProfile}
                          >
                            Add Languages
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          )}

          {currentView === 'messages' && student && (
            <MessagingPanel student={student} />
          )}

          {currentView === 'jobs' && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Briefcase className="h-5 w-5" />
                    <span>Job Opportunities</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                      <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Complete Your Profile to Unlock Opportunities</h4>
                      <p className="text-sm text-blue-800 dark:text-blue-200 mb-3">
                        Employers will be able to find and contact you once your profile is 100% complete with:
                      </p>
                      <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                        <li>✓ Video Resume</li>
                        <li>✓ Psychometric Assessment Results</li>
                        <li>✓ Complete Profile Information</li>
                        <li>✓ Project Portfolio</li>
                      </ul>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Card className="border-green-200 dark:border-green-700">
                        <CardContent className="p-4">
                          <h4 className="font-medium text-green-800 dark:text-green-200 mb-2">✅ Profile Complete</h4>
                          <p className="text-sm text-green-700 dark:text-green-300 mb-3">
                            Once complete, you'll be visible to 10,000+ companies in our network.
                          </p>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => setCurrentView('profile')}
                            data-testid="button-complete-profile"
                          >
                            Complete Profile
                          </Button>
                        </CardContent>
                      </Card>

                      <Card className="border-orange-200 dark:border-orange-700">
                        <CardContent className="p-4">
                          <h4 className="font-medium text-orange-800 dark:text-orange-200 mb-2">📧 Get Notified</h4>
                          <p className="text-sm text-orange-700 dark:text-orange-300 mb-3">
                            We'll email you when companies express interest in your profile.
                          </p>
                          <Button size="sm" variant="outline" disabled>
                            Notifications Active
                          </Button>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {currentView === 'store' && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Store className="h-5 w-5" />
                    <span>Career Readiness Tools</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Card className="border-dashed border-2 border-gray-300 dark:border-gray-600">
                      <CardContent className="p-6 text-center">
                        <div className="h-12 w-12 bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg flex items-center justify-center mx-auto mb-4">
                          <Brain className="h-6 w-6" />
                        </div>
                        <h4 className="font-medium mb-2">AI Resume Reviewer</h4>
                        <p className="text-sm text-muted-foreground mb-4">
                          Get instant AI-powered feedback on your resume to improve your chances.
                        </p>
                        <Button size="sm" variant="outline" disabled>
                          Coming Soon
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="border-dashed border-2 border-gray-300 dark:border-gray-600">
                      <CardContent className="p-6 text-center">
                        <div className="h-12 w-12 bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-lg flex items-center justify-center mx-auto mb-4">
                          <MessageSquare className="h-6 w-6" />
                        </div>
                        <h4 className="font-medium mb-2">Mock Interview Simulator</h4>
                        <p className="text-sm text-muted-foreground mb-4">
                          Practice interviews with AI and get real-time feedback on your performance.
                        </p>
                        <Button size="sm" variant="outline" disabled>
                          Coming Soon
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="border-dashed border-2 border-gray-300 dark:border-gray-600">
                      <CardContent className="p-6 text-center">
                        <div className="h-12 w-12 bg-purple-100 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-lg flex items-center justify-center mx-auto mb-4">
                          <TrendingUp className="h-6 w-6" />
                        </div>
                        <h4 className="font-medium mb-2">Skill Assessment</h4>
                        <p className="text-sm text-muted-foreground mb-4">
                          Take skill-specific tests to validate your technical abilities.
                        </p>
                        <Button size="sm" variant="outline" disabled>
                          Coming Soon
                        </Button>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="mt-8 p-4 bg-muted/30 rounded-lg">
                    <h4 className="font-medium mb-2">💡 Meanwhile, focus on completing your profile!</h4>
                    <p className="text-sm text-muted-foreground">
                      The best way to improve your career readiness right now is to complete your video resume and psychometric assessment. 
                      These tools will be available once you've finished the essentials.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </main>
      </div>

      {/* Upload Assessment Modal */}
      <Dialog open={showUploadModal.show} onOpenChange={(open) => !open && setShowUploadModal({ type: null, show: false })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {showUploadModal.type === 'video' ? 'Submit Video Resume Completion' : 'Upload Psychometric Assessment Results'}
            </DialogTitle>
            <DialogDescription>
              {showUploadModal.type === 'video' 
                ? 'After completing your video resume at the external platform, provide the completion URL here. Our team will review and approve it.' 
                : 'Please provide the URL/link to your completed assessment results from the external platform.'
              }
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="upload-url">URL/Link</Label>
              <Input
                id="upload-url"
                placeholder={`Enter ${showUploadModal.type === 'video' ? 'video' : 'results'} URL...`}
                value={uploadUrl}
                onChange={(e) => setUploadUrl(e.target.value)}
                data-testid="input-upload-url"
              />
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setShowUploadModal({ type: null, show: false });
                setUploadUrl('');
              }}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleUploadSubmit} 
              disabled={submitAssessmentMutation.isPending}
              data-testid="button-submit-upload"
            >
              {submitAssessmentMutation.isPending ? 'Uploading...' : 'Submit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Profile Modal */}
      <Dialog open={showEditModal} onOpenChange={(open) => !open && setShowEditModal(false)}>
        <DialogContent className="max-w-2xl h-[85vh] flex flex-col p-0">
          <DialogHeader className="flex-shrink-0 p-6 pb-0">
            <DialogTitle>Edit Your Profile</DialogTitle>
            <DialogDescription>
              Update your profile information to help employers find the best opportunities for you.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-6 pt-4">
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Full Name</Label>
                <Input
                  id="edit-name"
                  value={editFormData.name || ''}
                  onChange={(e) => setEditFormData({...editFormData, name: e.target.value})}
                  data-testid="input-edit-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Phone Number</Label>
                <Input
                  id="edit-phone"
                  value={editFormData.phone || ''}
                  onChange={(e) => setEditFormData({...editFormData, phone: e.target.value})}
                  data-testid="input-edit-phone"
                />
              </div>
            </div>
            
            {/* Academic Information */}
            <div className="space-y-4">
              <Label className="text-lg font-medium">Academic Information</Label>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Degree Selection */}
                <div className="space-y-2">
                  <Label>Degree Level</Label>
                  <Select value={selectedDegree} onValueChange={(value) => {
                    setSelectedDegree(value);
                    setEditFormData({...editFormData, degree: value, course: ''});
                  }}>
                    <SelectTrigger data-testid="select-edit-degree">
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
                <div className="space-y-2">
                  <Label>Course</Label>
                  <Select 
                    value={editFormData.course || ''} 
                    onValueChange={(value) => setEditFormData({...editFormData, course: value})}
                    disabled={!selectedDegree}
                  >
                    <SelectTrigger data-testid="select-edit-course">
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
                <div className="space-y-2">
                  <Label>Graduation Year</Label>
                  <Select value={editFormData.year || ''} onValueChange={(value) => setEditFormData({...editFormData, year: value})}>
                    <SelectTrigger data-testid="select-edit-year">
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

              {/* University Selection */}
              <div className="space-y-2">
                <Label>University</Label>
                <UniversitySelect
                  value={editFormData.university || ''}
                  onChange={(university: string) => setEditFormData({...editFormData, university})}
                  placeholder="Select university..."
                />
              </div>
            </div>


            {/* Skills Section */}
            <div className="space-y-4">
              <Label className="text-lg font-medium">Skills & Expertise</Label>
              
              {/* Technical Skills */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">Technical Skills</Label>
                  <Badge variant="secondary">
                    {(editFormData.hardSkills || []).length}/15 selected
                  </Badge>
                </div>
                
                {editFormData.hardSkills && editFormData.hardSkills.length > 0 && (
                  <div className="flex flex-wrap gap-2 p-3 border rounded-lg bg-muted/20">
                    {editFormData.hardSkills.map((skill: any, index: number) => (
                      <div key={index} className="flex items-center gap-2 p-2 bg-blue-50 border border-blue-200 rounded-md">
                        <span className="font-medium text-sm">{skill.skillName}</span>
                        <Badge variant="outline" className="text-xs">
                          {skill.proficiency === 'know_about' ? 'Beginner' : 
                           skill.proficiency === 'can_use' ? 'Intermediate' : 'Advanced'}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const newSkills = editFormData.hardSkills.filter((_: any, i: number) => i !== index);
                            setEditFormData({...editFormData, hardSkills: newSkills});
                          }}
                          className="h-6 w-6 p-0 hover:bg-red-100"
                        >
                          <X className="h-3 w-3 text-red-500" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-sm text-muted-foreground">
                  Skills are managed during the full application process. Contact admin to update your skills.
                </p>
              </div>

              {/* Soft Skills */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">Soft Skills</Label>
                  <Badge variant="secondary">
                    {(editFormData.softSkills || []).length}/15 selected
                  </Badge>
                </div>
                
                {editFormData.softSkills && editFormData.softSkills.length > 0 && (
                  <div className="flex flex-wrap gap-2 p-3 border rounded-lg bg-muted/20">
                    {editFormData.softSkills.map((skill: any, index: number) => (
                      <div key={index} className="flex items-center gap-2 p-2 bg-purple-50 border border-purple-200 rounded-md">
                        <span className="font-medium text-sm">{skill.skillName}</span>
                        <Badge variant="outline" className="text-xs">
                          {skill.proficiency === 'know_about' ? 'Beginner' : 
                           skill.proficiency === 'can_use' ? 'Intermediate' : 'Advanced'}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const newSkills = editFormData.softSkills.filter((_: any, i: number) => i !== index);
                            setEditFormData({...editFormData, softSkills: newSkills});
                          }}
                          className="h-6 w-6 p-0 hover:bg-red-100"
                        >
                          <X className="h-3 w-3 text-red-500" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-sm text-muted-foreground">
                  Skills are managed during the full application process. Contact admin to update your skills.
                </p>
              </div>
            </div>

            {/* Internship Preferences */}
            <div className="space-y-4">
              <Label className="text-lg font-medium">Internship Preferences</Label>
              
              {/* Work Mode */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Work Mode Preference</Label>
                <RadioGroup 
                  value={editFormData.internshipMode || ''} 
                  onValueChange={(value) => setEditFormData({...editFormData, internshipMode: value})}
                  className="grid grid-cols-1 md:grid-cols-3 gap-3"
                >
                  <div className="flex items-center space-x-3 p-3 border border-input rounded-lg hover:border-primary transition-colors cursor-pointer">
                    <RadioGroupItem value="on_site" id="edit-on-site" />
                    <div className="flex-1">
                      <Label htmlFor="edit-on-site" className="font-medium cursor-pointer">🏢 On-site</Label>
                      <p className="text-xs text-muted-foreground">Work from office</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3 p-3 border border-input rounded-lg hover:border-primary transition-colors cursor-pointer">
                    <RadioGroupItem value="remote" id="edit-remote" />
                    <div className="flex-1">
                      <Label htmlFor="edit-remote" className="font-medium cursor-pointer">🏠 Remote</Label>
                      <p className="text-xs text-muted-foreground">Work from home</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3 p-3 border border-input rounded-lg hover:border-primary transition-colors cursor-pointer">
                    <RadioGroupItem value="hybrid" id="edit-hybrid" />
                    <div className="flex-1">
                      <Label htmlFor="edit-hybrid" className="font-medium cursor-pointer">🔄 Hybrid</Label>
                      <p className="text-xs text-muted-foreground">Mix of both</p>
                    </div>
                  </div>
                </RadioGroup>
              </div>

              {/* Duration */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Preferred Duration</Label>
                <RadioGroup 
                  value={editFormData.internshipDuration || ''} 
                  onValueChange={(value) => setEditFormData({...editFormData, internshipDuration: value})}
                  className="space-y-2"
                >
                  <div className="flex items-center space-x-3 p-3 border border-input rounded-md hover:border-primary transition-colors cursor-pointer">
                    <RadioGroupItem value="2_3_months" id="edit-2-3-months" />
                    <Label htmlFor="edit-2-3-months" className="font-medium cursor-pointer">2-3 months</Label>
                  </div>
                  <div className="flex items-center space-x-3 p-3 border border-input rounded-md hover:border-primary transition-colors cursor-pointer">
                    <RadioGroupItem value="3_6_months" id="edit-3-6-months" />
                    <Label htmlFor="edit-3-6-months" className="font-medium cursor-pointer">3-6 months</Label>
                  </div>
                  <div className="flex items-center space-x-3 p-3 border border-input rounded-md hover:border-primary transition-colors cursor-pointer">
                    <RadioGroupItem value="6_months_plus" id="edit-6-months-plus" />
                    <Label htmlFor="edit-6-months-plus" className="font-medium cursor-pointer">6+ months</Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Availability */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Availability</Label>
                <Select 
                  value={editFormData.startDate || ''} 
                  onValueChange={(value) => setEditFormData({...editFormData, startDate: value})}
                >
                  <SelectTrigger data-testid="select-edit-availability">
                    <SelectValue placeholder="Select availability" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="immediate">Immediate</SelectItem>
                    <SelectItem value="within_month">Within a month</SelectItem>
                    <SelectItem value="specific">Specific date</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Preferred Roles */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-lg font-medium">Preferred Internship Roles</Label>
                <Badge 
                  variant={(editFormData.preferredRoles || []).length >= 1 && (editFormData.preferredRoles || []).length <= 3 ? "default" : "destructive"}
                >
                  {(editFormData.preferredRoles || []).length}/3 selected {(editFormData.preferredRoles || []).length === 0 && "(select 1-3)"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Select 1-3 roles that interest you most. This helps match you with relevant opportunities.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {availableRoles.map((role) => (
                  <div 
                    key={role.id} 
                    className="flex items-center space-x-3 p-3 border border-input rounded-lg hover:border-primary transition-colors cursor-pointer"
                    onClick={() => {
                      const currentRoles = editFormData.preferredRoles || [];
                      const isChecked = currentRoles.includes(role.id);
                      
                      if (isChecked) {
                        // Remove role
                        setEditFormData({
                          ...editFormData, 
                          preferredRoles: currentRoles.filter((r: string) => r !== role.id)
                        });
                      } else if (currentRoles.length < 3) {
                        // Add role (only if less than 3)
                        setEditFormData({
                          ...editFormData, 
                          preferredRoles: [...currentRoles, role.id]
                        });
                      }
                    }}
                    data-testid={`container-edit-role-${role.id}`}
                  >
                    <Checkbox
                      id={`edit-${role.id}`}
                      checked={(editFormData.preferredRoles || []).includes(role.id)}
                      onCheckedChange={(checked) => {
                        const currentRoles = editFormData.preferredRoles || [];
                        
                        if (checked && currentRoles.length < 3) {
                          setEditFormData({
                            ...editFormData, 
                            preferredRoles: [...currentRoles, role.id]
                          });
                        } else if (!checked) {
                          setEditFormData({
                            ...editFormData, 
                            preferredRoles: currentRoles.filter((r: string) => r !== role.id)
                          });
                        }
                      }}
                      disabled={!(editFormData.preferredRoles || []).includes(role.id) && (editFormData.preferredRoles || []).length >= 3}
                      data-testid={`checkbox-edit-role-${role.id}`}
                    />
                    <div className="flex-1 pointer-events-none">
                      <Label 
                        htmlFor={`edit-${role.id}`} 
                        className={`cursor-pointer flex items-center space-x-2 ${
                          !(editFormData.preferredRoles || []).includes(role.id) && (editFormData.preferredRoles || []).length >= 3 
                            ? 'text-muted-foreground' 
                            : 'text-foreground'
                        }`}
                      >
                        <span>{role.icon}</span>
                        <span className="text-sm">{role.name}</span>
                      </Label>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Show selected roles summary */}
              {(editFormData.preferredRoles || []).length > 0 && (
                <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg">
                  <p className="text-sm font-medium text-primary mb-2">Selected Roles:</p>
                  <div className="flex flex-wrap gap-2">
                    {(editFormData.preferredRoles || []).map((roleId: string) => {
                      const role = availableRoles.find((r) => r.id === roleId);
                      return role ? (
                        <Badge key={roleId} variant="secondary" className="text-xs">
                          {role.icon} {role.name}
                        </Badge>
                      ) : null;
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Achievements Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Achievements</h3>
              {editFormData.achievements && editFormData.achievements.map((achievement: any, index: number) => (
                <div key={index} className="p-4 border rounded-lg space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Achievement Title</Label>
                      <Input
                        value={achievement.title || ''}
                        onChange={(e) => {
                          const newAchievements = [...(editFormData.achievements || [])];
                          newAchievements[index] = { ...achievement, title: e.target.value };
                          setEditFormData({...editFormData, achievements: newAchievements});
                        }}
                        placeholder="e.g., First Place in Coding Competition"
                        data-testid={`input-achievement-title-${index}`}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Type</Label>
                      <select
                        className="w-full px-3 py-2 border border-border bg-background text-foreground"
                        value={achievement.type || ''}
                        onChange={(e) => {
                          const newAchievements = [...(editFormData.achievements || [])];
                          newAchievements[index] = { ...achievement, type: e.target.value };
                          setEditFormData({...editFormData, achievements: newAchievements});
                        }}
                        data-testid={`select-achievement-type-${index}`}
                      >
                        <option value="">Select type</option>
                        <option value="award">Award</option>
                        <option value="competition">Competition</option>
                        <option value="certification">Certification</option>
                        <option value="presentation">Presentation</option>
                        <option value="recognition">Recognition</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Organization/Institution</Label>
                      <Input
                        value={achievement.organization || ''}
                        onChange={(e) => {
                          const newAchievements = [...(editFormData.achievements || [])];
                          newAchievements[index] = { ...achievement, organization: e.target.value };
                          setEditFormData({...editFormData, achievements: newAchievements});
                        }}
                        placeholder="e.g., Google, IEEE, College"
                        data-testid={`input-achievement-org-${index}`}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Date</Label>
                      <Input
                        type="date"
                        value={achievement.date || ''}
                        onChange={(e) => {
                          const newAchievements = [...(editFormData.achievements || [])];
                          newAchievements[index] = { ...achievement, date: e.target.value };
                          setEditFormData({...editFormData, achievements: newAchievements});
                        }}
                        data-testid={`input-achievement-date-${index}`}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <textarea
                      className="w-full px-3 py-2 border border-border bg-background text-foreground min-h-[80px] resize-none"
                      value={achievement.description || ''}
                      onChange={(e) => {
                        const newAchievements = [...(editFormData.achievements || [])];
                        newAchievements[index] = { ...achievement, description: e.target.value };
                        setEditFormData({...editFormData, achievements: newAchievements});
                      }}
                      placeholder="Describe your achievement and its significance"
                      data-testid={`textarea-achievement-desc-${index}`}
                    />
                  </div>
                  <Button 
                    type="button"
                    variant="destructive" 
                    size="sm"
                    onClick={() => {
                      const newAchievements = editFormData.achievements?.filter((_: any, i: number) => i !== index) || [];
                      setEditFormData({...editFormData, achievements: newAchievements});
                    }}
                    data-testid={`button-remove-achievement-${index}`}
                  >
                    Remove Achievement
                  </Button>
                </div>
              ))}
              <Button 
                type="button"
                variant="outline" 
                onClick={() => {
                  const newAchievements = [...(editFormData.achievements || []), { title: '', type: '', organization: '', date: '', description: '' }];
                  setEditFormData({...editFormData, achievements: newAchievements});
                }}
                data-testid="button-add-achievement"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Achievement
              </Button>
            </div>

            {/* Extracurriculars Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Extracurricular Activities</h3>
              {editFormData.extracurriculars && editFormData.extracurriculars.map((activity: any, index: number) => (
                <div key={index} className="p-4 border rounded-lg space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Activity Name</Label>
                      <Input
                        value={activity.name || ''}
                        onChange={(e) => {
                          const newActivities = [...(editFormData.extracurriculars || [])];
                          newActivities[index] = { ...activity, name: e.target.value };
                          setEditFormData({...editFormData, extracurriculars: newActivities});
                        }}
                        placeholder="e.g., Drama Club, Volunteer Work"
                        data-testid={`input-activity-name-${index}`}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Your Role</Label>
                      <Input
                        value={activity.role || ''}
                        onChange={(e) => {
                          const newActivities = [...(editFormData.extracurriculars || [])];
                          newActivities[index] = { ...activity, role: e.target.value };
                          setEditFormData({...editFormData, extracurriculars: newActivities});
                        }}
                        placeholder="e.g., President, Member, Coordinator"
                        data-testid={`input-activity-role-${index}`}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Type</Label>
                      <select
                        className="w-full px-3 py-2 border border-border bg-background text-foreground"
                        value={activity.type || ''}
                        onChange={(e) => {
                          const newActivities = [...(editFormData.extracurriculars || [])];
                          newActivities[index] = { ...activity, type: e.target.value };
                          setEditFormData({...editFormData, extracurriculars: newActivities});
                        }}
                        data-testid={`select-activity-type-${index}`}
                      >
                        <option value="">Select type</option>
                        <option value="club">Club</option>
                        <option value="volunteering">Volunteering</option>
                        <option value="leadership">Leadership</option>
                        <option value="sports">Sports</option>
                        <option value="arts">Arts & Culture</option>
                        <option value="community">Community Service</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label>Start Date</Label>
                      <Input
                        type="date"
                        value={activity.startDate || ''}
                        onChange={(e) => {
                          const newActivities = [...(editFormData.extracurriculars || [])];
                          newActivities[index] = { ...activity, startDate: e.target.value };
                          setEditFormData({...editFormData, extracurriculars: newActivities});
                        }}
                        data-testid={`input-activity-start-${index}`}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>End Date</Label>
                      <Input
                        type="date"
                        value={activity.endDate || ''}
                        min={activity.startDate || ''}
                        className={
                          activity.startDate && activity.endDate && new Date(activity.endDate) < new Date(activity.startDate)
                            ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                            : ''
                        }
                        onChange={(e) => {
                          const newActivities = [...(editFormData.extracurriculars || [])];
                          newActivities[index] = { ...activity, endDate: e.target.value };
                          setEditFormData({...editFormData, extracurriculars: newActivities});
                        }}
                        data-testid={`input-activity-end-${index}`}
                      />
                      {activity.startDate && activity.endDate && new Date(activity.endDate) < new Date(activity.startDate) && (
                        <p className="text-sm text-red-600 mt-1">
                          End date cannot be earlier than start date
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Organization</Label>
                    <Input
                      value={activity.organization || ''}
                      onChange={(e) => {
                        const newActivities = [...(editFormData.extracurriculars || [])];
                        newActivities[index] = { ...activity, organization: e.target.value };
                        setEditFormData({...editFormData, extracurriculars: newActivities});
                      }}
                      placeholder="e.g., College, NGO, Community Center"
                      data-testid={`input-activity-org-${index}`}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <textarea
                      className="w-full px-3 py-2 border border-border bg-background text-foreground min-h-[80px] resize-none"
                      value={activity.description || ''}
                      onChange={(e) => {
                        const newActivities = [...(editFormData.extracurriculars || [])];
                        newActivities[index] = { ...activity, description: e.target.value };
                        setEditFormData({...editFormData, extracurriculars: newActivities});
                      }}
                      placeholder="Describe your role and responsibilities"
                      data-testid={`textarea-activity-desc-${index}`}
                    />
                  </div>
                  <Button 
                    type="button"
                    variant="destructive" 
                    size="sm"
                    onClick={() => {
                      const newActivities = editFormData.extracurriculars?.filter((_: any, i: number) => i !== index) || [];
                      setEditFormData({...editFormData, extracurriculars: newActivities});
                    }}
                    data-testid={`button-remove-activity-${index}`}
                  >
                    Remove Activity
                  </Button>
                </div>
              ))}
              <Button 
                type="button"
                variant="outline" 
                onClick={() => {
                  const newActivities = [...(editFormData.extracurriculars || []), { name: '', role: '', type: '', startDate: '', endDate: '', organization: '', description: '' }];
                  setEditFormData({...editFormData, extracurriculars: newActivities});
                }}
                data-testid="button-add-activity"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Activity
              </Button>
            </div>

            {/* Languages Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Languages Known</h3>
              {editFormData.languages && editFormData.languages.map((language: any, index: number) => (
                <div key={index} className="p-4 border rounded-lg space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Language</Label>
                      <Input
                        value={language.language || ''}
                        onChange={(e) => {
                          const newLanguages = [...(editFormData.languages || [])];
                          newLanguages[index] = { ...language, language: e.target.value };
                          setEditFormData({...editFormData, languages: newLanguages});
                        }}
                        placeholder="e.g., English, Hindi, Spanish"
                        data-testid={`input-language-name-${index}`}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Proficiency Level</Label>
                      <select
                        className="w-full px-3 py-2 border border-border bg-background text-foreground"
                        value={language.proficiency || ''}
                        onChange={(e) => {
                          const newLanguages = [...(editFormData.languages || [])];
                          newLanguages[index] = { ...language, proficiency: e.target.value };
                          setEditFormData({...editFormData, languages: newLanguages});
                        }}
                        data-testid={`select-language-proficiency-${index}`}
                      >
                        <option value="">Select proficiency</option>
                        <option value="basic">Basic</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                        <option value="native">Native/Fluent</option>
                      </select>
                    </div>
                  </div>
                  <Button 
                    type="button"
                    variant="destructive" 
                    size="sm"
                    onClick={() => {
                      const newLanguages = editFormData.languages?.filter((_: any, i: number) => i !== index) || [];
                      setEditFormData({...editFormData, languages: newLanguages});
                    }}
                    data-testid={`button-remove-language-${index}`}
                  >
                    Remove Language
                  </Button>
                </div>
              ))}
              <Button 
                type="button"
                variant="outline" 
                onClick={() => {
                  const newLanguages = [...(editFormData.languages || []), { language: '', proficiency: '' }];
                  setEditFormData({...editFormData, languages: newLanguages});
                }}
                data-testid="button-add-language"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Language
              </Button>
            </div>
            </div>
          </div>
          <DialogFooter className="flex-shrink-0 border-t p-6 pt-4">
            <Button 
              variant="outline" 
              onClick={() => setShowEditModal(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleProfileSubmit} 
              disabled={updateProfileMutation.isPending}
              data-testid="button-save-profile"
            >
              {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Project Modal */}
      <Dialog open={showProjectModal} onOpenChange={setShowProjectModal}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingProject ? 'Edit Project' : 'Add New Project'}
            </DialogTitle>
            <DialogDescription>
              {editingProject 
                ? 'Update your project details below.' 
                : 'Showcase your work by adding a new project to your portfolio.'
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {/* Project Title and Category */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="project-title">Project Title *</Label>
                <Input
                  id="project-title"
                  placeholder="E-commerce Website with React"
                  value={projectFormData.title}
                  onChange={(e) => setProjectFormData(prev => ({ ...prev, title: e.target.value }))}
                  data-testid="input-project-title"
                />
              </div>
              <div>
                <Label htmlFor="project-category">Category *</Label>
                <Select 
                  value={projectFormData.category} 
                  onValueChange={(value) => setProjectFormData(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger data-testid="select-project-category">
                    <SelectValue placeholder="Select project category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="web_development">🌐 Web Development</SelectItem>
                    <SelectItem value="mobile_app">📱 Mobile App</SelectItem>
                    <SelectItem value="desktop_app">💻 Desktop Application</SelectItem>
                    <SelectItem value="machine_learning">🤖 Machine Learning</SelectItem>
                    <SelectItem value="data_science">📊 Data Science</SelectItem>
                    <SelectItem value="game_development">🎮 Game Development</SelectItem>
                    <SelectItem value="iot_hardware">🔧 IoT/Hardware</SelectItem>
                    <SelectItem value="ui_ux_design">🎨 UI/UX Design</SelectItem>
                    <SelectItem value="research">🔬 Research Project</SelectItem>
                    <SelectItem value="business">💼 Business/Marketing</SelectItem>
                    <SelectItem value="other">📁 Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {/* Description */}
            <div>
              <Label htmlFor="project-description">Description *</Label>
              <textarea
                id="project-description"
                className="w-full p-3 border rounded-md resize-y min-h-[100px] max-h-[200px]"
                placeholder="Describe what this project does, the problem it solves, your role, and key achievements..."
                value={projectFormData.description}
                onChange={(e) => setProjectFormData(prev => ({ ...prev, description: e.target.value }))}
                data-testid="textarea-project-description"
              />
            </div>

            {/* Duration and Team Size */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="project-duration">Duration</Label>
                <Select 
                  value={projectFormData.duration || ''} 
                  onValueChange={(value) => setProjectFormData(prev => ({ ...prev, duration: value }))}
                >
                  <SelectTrigger data-testid="select-project-duration">
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="less_than_week">Less than a week</SelectItem>
                    <SelectItem value="1_2_weeks">1-2 weeks</SelectItem>
                    <SelectItem value="1_month">1 month</SelectItem>
                    <SelectItem value="2_3_months">2-3 months</SelectItem>
                    <SelectItem value="6_months">6 months</SelectItem>
                    <SelectItem value="1_year_plus">1 year or more</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="project-team-size">Team Size</Label>
                <Select 
                  value={projectFormData.teamSize || ''} 
                  onValueChange={(value) => setProjectFormData(prev => ({ ...prev, teamSize: value }))}
                >
                  <SelectTrigger data-testid="select-project-team-size">
                    <SelectValue placeholder="Select team size" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="individual">Individual project</SelectItem>
                    <SelectItem value="2_3">2-3 members</SelectItem>
                    <SelectItem value="4_6">4-6 members</SelectItem>
                    <SelectItem value="7_plus">7+ members</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Links */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="project-github">GitHub Repository</Label>
                <Input
                  id="project-github"
                  placeholder="https://github.com/username/repo"
                  value={projectFormData.githubUrl || ''}
                  onChange={(e) => setProjectFormData(prev => ({ ...prev, githubUrl: e.target.value }))}
                  data-testid="input-project-github"
                />
              </div>
              <div>
                <Label htmlFor="project-live">Live Demo URL</Label>
                <Input
                  id="project-live"
                  placeholder="https://your-project.com"
                  value={projectFormData.liveUrl || ''}
                  onChange={(e) => setProjectFormData(prev => ({ ...prev, liveUrl: e.target.value }))}
                  data-testid="input-project-live"
                />
              </div>
            </div>
            
            {/* Skills & Technologies Used */}
            <div>
              <Label className="text-foreground mb-2 block">Skills & Technologies Used * (at least 1)</Label>
              <div className="space-y-3">
                <Select onValueChange={(value) => {
                  const currentSkills = Array.isArray(projectFormData.skillsUsed) 
                    ? projectFormData.skillsUsed 
                    : [];
                  
                  if (!currentSkills.includes(value)) {
                    setProjectFormData(prev => ({
                      ...prev,
                      skillsUsed: [...currentSkills, value]
                    }));
                  }
                }}>
                  <SelectTrigger data-testid="select-project-skills">
                    <SelectValue placeholder="Add skills used in this project" />
                  </SelectTrigger>
                  <SelectContent>
                    {allSkills
                      .filter(skill => {
                        const currentSkills = Array.isArray(projectFormData.skillsUsed) 
                          ? projectFormData.skillsUsed 
                          : (projectFormData.skillsUsed || '').split(',').map(s => s.trim()).filter(Boolean);
                        return !currentSkills.includes(skill.name);
                      })
                      .map((skill) => (
                        <SelectItem key={skill.name} value={skill.name}>
                          {skill.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                
                {(() => {
                  const currentSkills = Array.isArray(projectFormData.skillsUsed) 
                    ? projectFormData.skillsUsed 
                    : [];
                  
                  return currentSkills.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {currentSkills.map((skill: string, skillIndex: number) => (
                        <Badge 
                          key={skillIndex} 
                          variant="secondary" 
                          className="flex items-center space-x-1"
                        >
                          <span>{skill}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const newSkills = currentSkills.filter((_, idx) => idx !== skillIndex);
                              setProjectFormData(prev => ({
                                ...prev,
                                skillsUsed: newSkills
                              }));
                            }}
                            className="ml-1 hover:text-destructive"
                          >
                            ×
                          </button>
                        </Badge>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
          
          <DialogFooter className="flex justify-end space-x-2 pt-4">
            <Button 
              variant="outline" 
              onClick={() => {
                setShowProjectModal(false);
                setEditingProject(null);
                setProjectFormData({ 
                  title: '', 
                  description: '', 
                  skillsUsed: [], 
                  category: '',
                  duration: '',
                  teamSize: '',
                  githubUrl: '',
                  liveUrl: '',
                  link: '', 
                  fileUrl: '', 
                  fileName: '' 
                });
              }}
              data-testid="button-project-cancel"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleProjectSubmit}
              disabled={addProjectMutation.isPending || updateProjectMutation.isPending}
              data-testid="button-project-save"
            >
              {addProjectMutation.isPending || updateProjectMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  {editingProject ? 'Updating...' : 'Adding...'}
                </>
              ) : (
                editingProject ? 'Update Project' : 'Add Project'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}