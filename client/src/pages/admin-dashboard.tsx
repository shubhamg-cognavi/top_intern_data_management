import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import StudentDetailModal from "@/components/admin/student-detail-modal";
import StudentTableView from "@/components/admin/student-table-view";
import ModelManagementPanel from "@/components/admin/model-management-panel";
import NotificationPanel from "@/components/admin/notification-panel";
import ActivityLogs from "@/components/admin/activity-logs";
import RankingManagement from "@/components/admin/ranking-management";
import CSVUploadPanel from "@/components/admin/csv-upload-panel";
import { type Student } from "@shared/schema";
import { 
  Compass, 
  LogOut, 
  Users, 
  Clock, 
  CheckCircle, 
  Briefcase,
  Table,
  Settings,
  Bell,
  Activity,
  Trophy,
  Upload
} from "lucide-react";
import cognaviLogo from "@assets/cognavi horizontal logo_1756411320047.png";

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isModelPanelOpen, setIsModelPanelOpen] = useState(false);
  const [isNotificationPanelOpen, setIsNotificationPanelOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("activity-logs");
  const [studentToScore, setStudentToScore] = useState<Student | null>(null);
  const { toast } = useToast();

  // Check authentication
  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      toast({
        title: "Access Denied",
        description: "Please log in to access the admin dashboard.",
        variant: "destructive",
      });
      setLocation('/admin/login');
    }
  }, [setLocation, toast]);

  // Get admin data
  const adminData = JSON.parse(localStorage.getItem('adminData') || '{}');

  // Handle scoring a student
  const handleScoreStudent = (student: Student) => {
    setStudentToScore(student);
    setActiveTab("rankings");
  };

  // Fetch metrics
  const { data: metrics } = useQuery({
    queryKey: ['/api/admin/metrics'],
    queryFn: async () => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/metrics', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch metrics');
      return response.json();
    },
  });

  // Fetch students
  const { data: students = [], refetch: refetchStudents } = useQuery({
    queryKey: ['/api/students'],
    queryFn: async () => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/students', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch students');
      return response.json();
    },
  });

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminData');
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out.",
    });
    setLocation('/');
  };

  const metricsData = [
    {
      title: "Total Applications",
      value: metrics?.total || 0,
      icon: Users,
      color: "bg-primary/10 text-primary"
    },
    {
      title: "Under Review",
      value: metrics?.underReview || 0,
      icon: Clock,
      color: "bg-yellow-500/10 text-yellow-500"
    },
    {
      title: "Accepted",
      value: metrics?.accepted || 0,
      icon: CheckCircle,
      color: "bg-green-500/10 text-green-500"
    },
    {
      title: "Live Placements",
      value: metrics?.live || 0,
      icon: Briefcase,
      color: "bg-purple-500/10 text-purple-500"
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                  <Compass className="text-primary-foreground text-sm" />
                </div>
                <img src={cognaviLogo} alt="Cognavi" className="h-6" />
              </div>
              <Badge variant="secondary">Admin Dashboard</Badge>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-muted-foreground">
                Welcome, {adminData.name}
              </span>
              <Button
                variant="outline"
                onClick={() => setIsModelPanelOpen(true)}
                data-testid="button-model-management"
              >
                <Settings className="mr-2 h-4 w-4" />
                Manage Models
              </Button>
              <Button
                variant="ghost"
                onClick={handleLogout}
                data-testid="button-logout"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {metricsData.map((metric) => (
              <Card key={metric.title}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{metric.title}</p>
                      <p className="text-2xl font-bold text-foreground" data-testid={`metric-${metric.title.toLowerCase().replace(/\s+/g, '-')}`}>
                        {metric.value}
                      </p>
                    </div>
                    <div className={`p-3 rounded-full ${metric.color}`}>
                      <metric.icon className="h-5 w-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Dashboard Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:grid-cols-5">
              <TabsTrigger value="activity-logs" className="flex items-center space-x-2" data-testid="tab-activity-logs">
                <Activity className="h-4 w-4" />
                <span>Activity Logs</span>
              </TabsTrigger>
              <TabsTrigger value="table" className="flex items-center space-x-2" data-testid="tab-students">
                <Users className="h-4 w-4" />
                <span>Students</span>
              </TabsTrigger>
              <TabsTrigger value="rankings" className="flex items-center space-x-2" data-testid="tab-rankings">
                <Trophy className="h-4 w-4" />
                <span>Rankings</span>
              </TabsTrigger>
              <TabsTrigger value="csv-upload" className="flex items-center space-x-2" data-testid="tab-csv-upload">
                <Upload className="h-4 w-4" />
                <span>CSV Upload</span>
              </TabsTrigger>
              <TabsTrigger value="notifications" className="flex items-center space-x-2" data-testid="tab-notifications">
                <Bell className="h-4 w-4" />
                <span>Notifications</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="activity-logs">
              <ActivityLogs />
            </TabsContent>

            <TabsContent value="table">
              <StudentTableView 
                onViewStudent={setSelectedStudent}
                onScoreStudent={handleScoreStudent}
              />
            </TabsContent>

            <TabsContent value="rankings">
              <RankingManagement selectedStudent={studentToScore} />
            </TabsContent>

            <TabsContent value="csv-upload">
              <CSVUploadPanel />
            </TabsContent>

            <TabsContent value="notifications">
              <NotificationPanel />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Student Detail Modal */}
      {selectedStudent && (
        <StudentDetailModal
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
          onUpdate={refetchStudents}
        />
      )}

      {/* Model Management Panel */}
      <ModelManagementPanel
        isOpen={isModelPanelOpen}
        onClose={() => setIsModelPanelOpen(false)}
      />
    </div>
  );
}
