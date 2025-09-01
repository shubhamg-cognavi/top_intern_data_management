import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  X, 
  Settings, 
  GraduationCap, 
  BookOpen, 
  Brain, 
  Link, 
  Calendar, 
  Plus,
  Database,
  Briefcase
} from "lucide-react";
import UniversityManagement from "./models/university-management";
import CourseManagement from "./models/course-management";
import SkillsManagement from "./skills-management";
import AssessmentLinksManagement from "./models/assessment-links-management";
import InterviewRequestsManagement from "./models/interview-requests-management";
import AvailableRolesManagement from "./models/available-roles-management";

interface ModelManagementPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

const managementSections = [
  {
    id: "universities",
    title: "Universities",
    description: "Manage university database and search options",
    icon: GraduationCap,
    color: "text-blue-600",
    component: UniversityManagement
  },
  {
    id: "courses",
    title: "Courses",
    description: "Manage degree programs and course offerings",
    icon: BookOpen,
    color: "text-green-600", 
    component: CourseManagement
  },
  {
    id: "skills",
    title: "Skills Master",
    description: "Manage technical and soft skills database with stream mapping",
    icon: Brain,
    color: "text-purple-600",
    component: SkillsManagement
  },
  {
    id: "available-roles",
    title: "Available Roles",
    description: "Manage internship roles for application form",
    icon: Briefcase,
    color: "text-indigo-600",
    component: AvailableRolesManagement
  },
  {
    id: "assessments",
    title: "Assessment Links",
    description: "Configure video resume and psychometric test links",
    icon: Link,
    color: "text-orange-600",
    component: AssessmentLinksManagement
  },
  {
    id: "interviews",
    title: "Interview Requests",
    description: "Monitor and manage interview scheduling",
    icon: Calendar,
    color: "text-red-600",
    component: InterviewRequestsManagement
  }
];

export default function ModelManagementPanel({ isOpen, onClose }: ModelManagementPanelProps) {
  const [activeSection, setActiveSection] = useState<string>("universities");

  if (!isOpen) return null;

  const ActiveComponent = managementSections.find(section => section.id === activeSection)?.component || UniversityManagement;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex">
      {/* Side Panel */}
      <div className="w-80 bg-card border-r border-border shadow-xl flex flex-col">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-primary/10 text-primary rounded-lg">
                <Database className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Model Management</h2>
                <p className="text-xs text-muted-foreground">Configure platform data</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              data-testid="button-close-model-panel"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-2">
            {managementSections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`w-full text-left p-3 rounded-lg border transition-all ${
                  activeSection === section.id
                    ? 'bg-primary/10 border-primary/20 shadow-sm'
                    : 'bg-card border-border hover:bg-muted/50'
                }`}
                data-testid={`button-section-${section.id}`}
              >
                <div className="flex items-start space-x-3">
                  <section.icon className={`h-5 w-5 mt-0.5 ${
                    activeSection === section.id ? 'text-primary' : section.color
                  }`} />
                  <div className="flex-1 min-w-0">
                    <h3 className={`font-medium text-sm ${
                      activeSection === section.id ? 'text-primary' : 'text-foreground'
                    }`}>
                      {section.title}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {section.description}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 border-t border-border">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Quick Actions</span>
            <Badge variant="secondary" className="text-xs">
              {managementSections.length} modules
            </Badge>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 bg-background overflow-y-auto">
        <div className="p-6">
          <div className="mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  {managementSections.find(s => s.id === activeSection)?.title}
                </h1>
                <p className="text-muted-foreground mt-1">
                  {managementSections.find(s => s.id === activeSection)?.description}
                </p>
              </div>
              <Button
                variant="outline"
                onClick={onClose}
                data-testid="button-close-main"
              >
                Close Panel
              </Button>
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg">
            <ActiveComponent />
          </div>
        </div>
      </div>
    </div>
  );
}