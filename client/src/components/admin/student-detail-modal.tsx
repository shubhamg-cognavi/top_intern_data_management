import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { type Student } from "@shared/schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import AdminMessagingPanel from "@/components/admin/admin-messaging-panel";
import AssessmentLinksModal from "@/components/admin/assessment-links-modal";
import { 
  X, 
  User, 
  Mail, 
  Phone, 
  University, 
  Calendar, 
  Play,
  PieChart,
  ExternalLink,
  FileText
} from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

interface StudentDetailModalProps {
  student: Student;
  onClose: () => void;
  onUpdate: () => void;
}

const statusOptions = [
  { value: 'invited', label: 'Invited', color: 'bg-blue-500' },
  { value: 'applied', label: 'Applied', color: 'bg-green-500' },
  { value: 'under_review', label: 'Under Review', color: 'bg-yellow-500' },
  { value: 'accepted', label: 'Accepted', color: 'bg-emerald-500' },
  { value: 'live', label: 'Live', color: 'bg-purple-500' },
];

export default function StudentDetailModal({ student, onClose, onUpdate }: StudentDetailModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateStatusMutation = useMutation({
    mutationFn: async (status: string) => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/students/${student.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error('Failed to update status');
      return response.json();
    },
    onSuccess: (updatedStudent, status) => {
      const statusLabel = statusOptions.find(s => s.value === status)?.label;
      toast({
        title: "Status Updated",
        description: `${student.name} moved to ${statusLabel}`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/metrics'] });
      onUpdate();
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update student status",
        variant: "destructive",
      });
    },
  });

  const approveVideoResumeMutation = useMutation({
    mutationFn: async () => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/students/${student.id}/approve-video`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to approve video resume');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Video Resume Approved",
        description: `${student.name}'s video resume has been approved. They can now access psychometric assessment.`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
      onUpdate();
    },
    onError: (error: any) => {
      toast({
        title: "Approval Failed",
        description: error.message || "Failed to approve video resume",
        variant: "destructive",
      });
    },
  });

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Not specified";
    return new Date(dateString).toLocaleDateString();
  };

  const currentStatus = statusOptions.find(s => s.value === student.status);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <CardHeader className="border-b">
          <div className="flex justify-between items-start">
            <div className="flex items-center space-x-4">
              <Avatar className="h-16 w-16">
                {student.profilePhoto ? (
                  <AvatarImage 
                    src={student.profilePhoto} 
                    alt={student.name || 'Student'} 
                  />
                ) : null}
                <AvatarFallback>
                  <User className="h-8 w-8 text-muted-foreground" />
                </AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-2xl" data-testid={`text-student-detail-name-${student.id}`}>
                  {student.name}
                </CardTitle>
                <p className="text-muted-foreground">Student ID: {student.id.slice(-8).toUpperCase()}</p>
                <p className="text-sm text-muted-foreground">
                  {student.course} • {student.university} • {student.year}
                </p>
              </div>
            </div>
            <div className="text-right">
              <Badge className={`${currentStatus?.color} text-white mb-2 rounded-none`}>
                {currentStatus?.label || student.status}
              </Badge>
              <p className="text-xs text-muted-foreground">
                Applied {student.appliedAt ? formatDate(student.appliedAt.toString()) : 'Not specified'}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="absolute top-4 right-4 bg-white hover:bg-gray-100 border-gray-300 shadow-sm"
            onClick={onClose}
            data-testid="button-close-student-detail"
          >
            <X className="h-4 w-4 text-gray-600" />
          </Button>
        </CardHeader>
        
        <CardContent className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Main Info */}
            <div className="lg:col-span-2 space-y-6">
              {/* Skills */}
              <div>
                <h3 className="font-semibold text-foreground mb-3">Technical Skills ({student.technicalSkills?.length || 0})</h3>
                <div className="flex flex-wrap gap-2 mb-4">
                  {student.technicalSkills?.map((skillObj, index) => (
                    <Badge key={index} variant="secondary" className="rounded-none">
                      {typeof skillObj === 'string' ? skillObj : skillObj.skill}
                    </Badge>
                  ))}
                </div>
                
                <h3 className="font-semibold text-foreground mb-3">Soft Skills ({student.softSkills?.length || 0})</h3>
                <div className="flex flex-wrap gap-2">
                  {student.softSkills?.map((skillObj, index) => (
                    <Badge key={index} variant="outline" className="rounded-none">
                      {typeof skillObj === 'string' ? skillObj : skillObj.skill}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Projects */}
              {student.projects && student.projects.length > 0 && (
                <div>
                  <h3 className="font-semibold text-foreground mb-3">Key Projects ({student.projects.length})</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {student.projects.map((project, index) => (
                      <Card key={index} className="bg-primary/5 border border-primary/20">
                        <CardContent className="p-4">
                          <div className="flex items-center space-x-2 mb-2">
                            <FileText className="h-4 w-4 text-primary" />
                            <h4 className="font-medium text-foreground">{project.title}</h4>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{project.description}</p>
                          {project.link && (
                            <Button variant="link" size="sm" className="p-0 h-auto text-primary" asChild>
                              <a href={project.link} target="_blank" rel="noopener noreferrer">
                                View Project <ExternalLink className="ml-1 h-3 w-3" />
                              </a>
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Availability */}
              <div>
                <h3 className="font-semibold text-foreground mb-3">Availability & Preferences</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Start Date:</span>
                    <span className="text-foreground ml-2">
                      {student.startDate === 'immediate' && 'Immediately'}
                      {student.startDate === 'within_month' && 'Within a month'}
                      {student.startDate === 'specific' && formatDate(student.specificStartDate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Duration:</span>
                    <span className="text-foreground ml-2">
                      {student.duration === '1_month' && '1 month'}
                      {student.duration === 'up_to_6_months' && 'Up to 6 months'}
                      {student.duration === 'longer' && 'Longer than 6 months'}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Work Mode:</span>
                    <span className="text-foreground ml-2">
                      {student.internshipMode === 'remote' && 'Remote'}
                      {student.internshipMode === 'hybrid' && 'Hybrid'}
                      {student.internshipMode === 'in_office' && 'On-site'}
                      {!student.internshipMode && 'Not specified'}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Preferred Location:</span>
                    <span className="text-foreground ml-2">
                      {student.internshipCity || 'Not specified'}
                    </span>
                  </div>
                </div>
                {student.preferredRoles && student.preferredRoles.length > 0 && (
                  <div className="mt-3">
                    <span className="text-muted-foreground text-sm">Preferred Roles:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {student.preferredRoles.map(role => (
                        <Badge key={role} variant="outline" className="text-xs rounded-none">
                          {role.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column - Contact & Actions */}
            <div className="space-y-6">
              {/* Assessments */}
              <div>
                <h3 className="font-semibold text-foreground mb-3">Assessments</h3>
                <div className="mb-3">
                  <AssessmentLinksModal student={student} />
                </div>
                
                <Card className="bg-muted/30 mb-4">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <Play className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h4 className="font-medium text-foreground">Video Resume</h4>
                          <div className="flex items-center space-x-2">
                            <Button variant="link" size="sm" className="p-0 h-auto text-primary" asChild>
                              <a 
                                href={`https://students.cognavi.com/top-intern-student/video-resume?email=${student.email}`} 
                                target="_blank" 
                                rel="noopener noreferrer"
                              >
                                View Video <ExternalLink className="ml-1 h-3 w-3" />
                              </a>
                            </Button>
                            {student.videoIntro && (
                              <Badge variant={student.videoResumeApproved ? "default" : "secondary"} className="text-xs rounded-none">
                                {student.videoResumeApproved ? "Approved" : "Pending Review"}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      {student.videoIntro && !student.videoResumeApproved && (
                        <Button
                          size="sm"
                          onClick={() => approveVideoResumeMutation.mutate()}
                          disabled={approveVideoResumeMutation.isPending}
                          data-testid="button-approve-video"
                        >
                          {approveVideoResumeMutation.isPending ? 'Approving...' : 'Approve'}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {student.psychometricResults && (
                  <Card className="bg-muted/30">
                    <CardContent className="p-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-accent/10 rounded-full flex items-center justify-center">
                          <PieChart className="h-5 w-5 text-accent" />
                        </div>
                        <div>
                          <h4 className="font-medium text-foreground">Personality Assessment</h4>
                          <Button variant="link" size="sm" className="p-0 h-auto text-primary" asChild>
                            <a href={student.psychometricResults} target="_blank" rel="noopener noreferrer">
                              View Results <ExternalLink className="ml-1 h-3 w-3" />
                            </a>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Send Message */}
              <div>
                <h3 className="font-semibold text-foreground mb-3">Communication</h3>
                <AdminMessagingPanel student={student} />
              </div>

              {/* Contact Info */}
              <div>
                <h3 className="font-semibold text-foreground mb-3">Contact Information</h3>
                <div className="space-y-2 text-sm">
                  {student.otp && (
                    <div className="flex items-center justify-between bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-3">
                      <div className="flex items-center space-x-2">
                        <User className="h-4 w-4 text-yellow-600" />
                        <span className="text-yellow-800 font-medium">Login Code:</span>
                      </div>
                      <span className="font-mono text-lg bg-yellow-100 px-3 py-1 rounded border text-yellow-900">
                        {student.otp}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center space-x-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-foreground">{student.email}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="text-foreground">{student.phone}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <University className="h-4 w-4 text-muted-foreground" />
                    <span className="text-foreground">{student.university}</span>
                  </div>
                </div>
              </div>

              {/* Resume Download */}
              {student.resumeUrl && (
                <div>
                  <h3 className="font-semibold text-foreground mb-3">Resume</h3>
                  <Button variant="outline" className="w-full" asChild>
                    <a 
                      href={student.resumeUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      data-testid="button-download-resume"
                    >
                      <FileText className="mr-2 h-4 w-4" />
                      Download Resume
                    </a>
                  </Button>
                </div>
              )}

              {/* Status Actions */}
              <div>
                <h3 className="font-semibold text-foreground mb-3">Update Status</h3>
                <div className="space-y-2">
                  {statusOptions
                    .filter(option => option.value !== student.status)
                    .map(option => (
                      <Button
                        key={option.value}
                        variant="outline"
                        className="w-full justify-start"
                        onClick={() => updateStatusMutation.mutate(option.value)}
                        disabled={updateStatusMutation.isPending}
                        data-testid={`button-update-status-${option.value}`}
                      >
                        <div className={`w-3 h-3 rounded-full ${option.color} mr-2`} />
                        Move to {option.label}
                      </Button>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
