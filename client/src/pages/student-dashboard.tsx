import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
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
  X
} from "lucide-react";
import cognaviLogo from "@assets/cognavi horizontal logo_1756411320047.png";

type ViewType = 'dashboard' | 'profile' | 'jobs' | 'store';

export default function StudentDashboard() {
  const [, setLocation] = useLocation();
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  const { student, isLoading, isAuthenticated } = useStudentAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch notifications
  const { data: notifications = [] } = useQuery({
    queryKey: ["/api/student/notifications"],
    queryFn: async () => {
      const token = localStorage.getItem('studentToken');
      const response = await apiRequest('GET', '/api/student/notifications', null, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      return response.json();
    },
    enabled: isAuthenticated,
  });

  // Mark notification as read
  const markReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const token = localStorage.getItem('studentToken');
      await apiRequest('PATCH', `/api/student/notifications/${notificationId}/read`, null, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/notifications"] });
    },
  });

  // Check authentication
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Access Denied",
        description: "Please log in to access your dashboard.",
        variant: "destructive",
      });
      setLocation('/student/login');
    }
  }, [isLoading, isAuthenticated, setLocation, toast]);

  const handleLogout = () => {
    localStorage.removeItem('studentToken');
    localStorage.removeItem('studentData');
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out.",
    });
    setLocation('/');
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
      {/* Sidebar */}
      <div className="fixed left-0 top-0 w-64 h-full bg-card border-r border-border">
        <div className="p-6">
          <div className="flex items-center space-x-2 mb-8">
            <img src={cognaviLogo} alt="Cognavi" className="h-6" />
          </div>
          
          <nav className="space-y-2">
            {sidebarItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setCurrentView(item.id)}
                className={`w-full flex items-center space-x-3 px-3 py-2 text-left transition-colors ${
                  currentView === item.id
                    ? 'bg-primary/10 text-primary border-r-2 border-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
                data-testid={`nav-${item.id}`}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 min-h-screen">
        {/* Header */}
        <header className="bg-card border-b border-border px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              {currentView === 'dashboard' && (
                <div>
                  <h1 className="text-2xl font-bold text-foreground">Welcome, {student?.name || 'Student'}!</h1>
                  <p className="text-muted-foreground">Your journey to a great career starts here.</p>
                </div>
              )}
              {currentView === 'profile' && (
                <h1 className="text-2xl font-bold text-foreground">My Profile</h1>
              )}
              {currentView === 'jobs' && (
                <h1 className="text-2xl font-bold text-foreground">Browse Jobs</h1>
              )}
              {currentView === 'store' && (
                <h1 className="text-2xl font-bold text-foreground">App Store</h1>
              )}
            </div>
            
            <div className="flex items-center space-x-4">
              {currentView === 'dashboard' && (
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <span>My Focus:</span>
                  <select className="bg-background border border-border text-foreground px-2 py-1">
                    <option>Internships</option>
                    <option>Full-time</option>
                    <option>Part-time</option>
                  </select>
                </div>
              )}
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <span>Welcome, {student?.email}</span>
                <Button variant="ghost" onClick={handleLogout} data-testid="button-logout">
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="p-8">
          {currentView === 'dashboard' && (
            <div className="space-y-6">
              {/* Progress Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      Your Internship Readiness
                      <Badge variant="secondary">60%</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">
                          You're on the right track! Complete the steps in your checklist to reach 100% and qualify for the Elite Talent Pool.
                        </p>
                        <Progress value={60} className="h-2" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-primary text-primary-foreground">
                  <CardHeader>
                    <CardTitle>Your Placement Season Begins In</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center">
                      <div className="text-4xl font-bold mb-2">95 Days</div>
                      <p className="text-primary-foreground/80">
                        Use the checklist and App Store below to get fully prepared.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Interview Requests */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                    <CardTitle>Your Readiness Checklist</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-sm">Complete Basic Profile</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-sm">Add 3+ Vetted Projects</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="w-4 h-4 border border-primary text-primary flex items-center justify-center text-xs font-bold">2</div>
                        <span className="text-sm text-muted-foreground">Upload Your Video Resume</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="w-4 h-4 border border-primary text-primary flex items-center justify-center text-xs font-bold">3</div>
                        <span className="text-sm text-muted-foreground">Complete Skills Assessment</span>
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
                        <h2 className="text-2xl font-bold text-foreground">{student?.name || 'Complete Your Profile'}</h2>
                        <p className="text-muted-foreground">
                          {student?.course ? `${student.course} from ${student.university}` : 'Add your education details'}
                        </p>
                        <div className="flex items-center space-x-2 mt-2">
                          <Badge variant="outline" className="text-primary">Open to Internship Offers</Badge>
                          <Badge variant="outline" className="text-primary">Elite Talent Pool</Badge>
                        </div>
                      </div>
                    </div>
                    <Button size="sm" variant="outline">
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Profile
                    </Button>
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
                      <button className="w-full text-left px-3 py-2 text-primary hover:bg-primary/5 transition-colors">
                        Professional Summary
                      </button>
                      <button className="w-full text-left px-3 py-2 text-muted-foreground hover:bg-muted/50 transition-colors">
                        Proof of Work: Projects
                      </button>
                      <button className="w-full text-left px-3 py-2 text-muted-foreground hover:bg-muted/50 transition-colors">
                        Skills & Expertise
                      </button>
                      <button className="w-full text-left px-3 py-2 text-muted-foreground hover:bg-muted/50 transition-colors">
                        Experience & Education
                      </button>
                      <button className="w-full text-left px-3 py-2 text-muted-foreground hover:bg-muted/50 transition-colors">
                        Credentials
                      </button>
                    </CardContent>
                  </Card>
                </div>

                {/* Right Column */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Professional Summary */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Professional Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground">
                        {student?.name ? 
                          `A highly motivated and creative student with a passion for solving complex problems. Experienced in the end-to-end process, from user research and wireframing to creating high-fidelity, interactive prototypes. Eager to apply my skills in a fast-paced, innovative environment to help build products that users love.` :
                          'Add your professional summary to showcase your skills and experience to potential employers.'
                        }
                      </p>
                    </CardContent>
                  </Card>

                  {/* Projects */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Proof of Work: Projects</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {student?.projects && student.projects.length > 0 ? 
                        student.projects.map((project: any, index: number) => (
                          <div key={index} className="flex space-x-4">
                            <div className={`w-12 h-12 ${mockProjects[index]?.color || 'bg-primary'} text-white flex items-center justify-center font-bold`}>
                              {index + 1}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium">{project.title}</h4>
                              <p className="text-sm text-muted-foreground">{project.description}</p>
                              {project.link && (
                                <Button variant="link" className="p-0 h-auto text-primary">
                                  View Case Study →
                                </Button>
                              )}
                            </div>
                          </div>
                        )) :
                        mockProjects.map((project, index) => (
                          <div key={index} className="flex space-x-4">
                            <div className={`w-12 h-12 ${project.color} text-white flex items-center justify-center font-bold`}>
                              {index + 1}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium">{project.title}</h4>
                              <p className="text-sm text-muted-foreground">{project.description}</p>
                              <Button variant="link" className="p-0 h-auto text-primary">
                                View Case Study →
                              </Button>
                            </div>
                          </div>
                        ))
                      }
                    </CardContent>
                  </Card>

                  {/* Skills */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Skills & Expertise</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {(student?.technicalSkills?.length ? student.technicalSkills : skills).map((skill: string, index: number) => (
                          <Badge key={index} variant="secondary">{skill}</Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Experience & Education */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Experience & Education</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div>
                        <h4 className="font-medium">
                          {student?.course || 'Add your current education'}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {student?.university || 'University name'} • {student?.year || 'Graduation year'}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          )}

          {currentView === 'jobs' && (
            <Card>
              <CardContent className="p-12 text-center">
                <Briefcase className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">Job Opportunities Coming Soon</h3>
                <p className="text-muted-foreground">
                  We're working on bringing you the best internship and job opportunities. Stay tuned!
                </p>
              </CardContent>
            </Card>
          )}

          {currentView === 'store' && (
            <Card>
              <CardContent className="p-12 text-center">
                <Store className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">App Store Coming Soon</h3>
                <p className="text-muted-foreground">
                  Access powerful tools like AI Resume Reviewer and Mock Interview Simulator to boost your career readiness.
                </p>
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}