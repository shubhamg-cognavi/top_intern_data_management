import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Download, Filter, Eye, MessageSquare, Calendar, Power, Clock } from "lucide-react";
import { type Student } from "@shared/schema";
import SendNotificationModal from "./send-notification-modal";
import CSVExportModal from "@/components/admin/csv-export-modal";
import { apiRequest } from "@/lib/queryClient";

interface StudentTableViewProps {
  onViewStudent: (student: Student) => void;
}

export default function StudentTableView({ onViewStudent }: StudentTableViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCSVModal, setShowCSVModal] = useState(false);
  const queryClient = useQueryClient();

  const { data: students = [], isLoading } = useQuery<Student[]>({
    queryKey: ['/api/students'],
  });

  // Mutation for toggling messaging permissions
  const toggleMessagingMutation = useMutation({
    mutationFn: async ({ studentId, canSendMessages }: { studentId: string, canSendMessages: boolean }) => {
      return apiRequest('PATCH', `/api/admin/students/${studentId}/permissions`, { canSendMessages });
    },
    onSuccess: () => {
      // Invalidate and refetch students data
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
    },
  });

  const handleToggleMessaging = (student: Student) => {
    toggleMessagingMutation.mutate({
      studentId: student.id,
      canSendMessages: !student.canSendMessages
    });
  };

  // Filter students based on search and status
  const filteredStudents = students.filter((student) => {
    const matchesSearch = !searchQuery || 
      student.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.university?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || student.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'invited': return 'outline';
      case 'applied': return 'secondary';
      case 'under_review': return 'default';
      case 'review_required': return 'destructive';
      case 'accepted': return 'default';
      case 'live': return 'default';
      case 'draft': return 'outline';
      default: return 'outline';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'invited': return 'text-blue-600';
      case 'applied': return 'text-yellow-600';
      case 'under_review': return 'text-purple-600';
      case 'review_required': return 'text-red-600';
      case 'accepted': return 'text-green-600';
      case 'live': return 'text-emerald-600';
      case 'draft': return 'text-gray-600';
      default: return 'text-gray-600';
    }
  };

  const formatDate = (date: string | Date | null) => {
    if (!date) return 'Not set';
    return new Date(date).toLocaleDateString();
  };

  const formatLastLogin = (date: string | Date | null) => {
    if (!date) return 'Never';
    const loginDate = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - loginDate.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return loginDate.toLocaleDateString();
  };

  const getActivityLevel = (lastLogin: string | Date | null) => {
    if (!lastLogin) return { label: 'Never', color: 'text-gray-500' };
    
    const diffMs = new Date().getTime() - new Date(lastLogin).getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays <= 7) return { label: 'Active', color: 'text-green-600' };
    if (diffDays <= 30) return { label: 'Recent', color: 'text-yellow-600' };
    return { label: 'Inactive', color: 'text-red-600' };
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="text-muted-foreground">Loading students...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Student Management Table</span>
            <Button 
              onClick={() => setShowCSVModal(true)}
              variant="outline"
              className="flex items-center gap-2 border border-gray-300 hover:border-gray-400 focus:border-gray-500"
              data-testid="button-export-csv"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Search and Filter Controls */}
          <div className="flex gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or university..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-students"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48" data-testid="select-status-filter">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="invited">Invited</SelectItem>
                <SelectItem value="applied">Applied</SelectItem>
                <SelectItem value="under_review">Under Review</SelectItem>
                <SelectItem value="review_required">Review Required</SelectItem>
                <SelectItem value="accepted">Accepted</SelectItem>
                <SelectItem value="live">Live</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Results Summary */}
          <div className="mb-4 text-sm text-muted-foreground">
            Showing {filteredStudents.length} of {students.length} students
          </div>

          {/* Students Table */}
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>University</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Skills</TableHead>
                  <TableHead>Applied Date</TableHead>
                  <TableHead>Last Login</TableHead>
                  <TableHead>Messaging</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      {searchQuery || statusFilter !== "all" 
                        ? "No students match your filters" 
                        : "No students found"
                      }
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredStudents.map((student) => (
                    <TableRow key={student.id} data-testid={`student-row-${student.id}`}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{student.name || 'No name'}</div>
                          <div className="text-sm text-muted-foreground">{student.email}</div>
                          <div className="text-sm text-muted-foreground">
                            {student.phone || 'No phone'}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{student.university || 'Not specified'}</div>
                          {student.course && (
                            <div className="text-sm text-muted-foreground">{student.course}</div>
                          )}
                          {student.year && (
                            <div className="text-sm text-muted-foreground">Year {student.year}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={getStatusBadgeVariant(student.status)}
                          className={getStatusColor(student.status)}
                        >
                          {student.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {(student.technicalSkills as string[] || []).length > 0 && (
                            <div className="text-sm">
                              <span className="font-medium">Tech:</span> {(student.technicalSkills as string[]).slice(0, 2).join(', ')}
                              {(student.technicalSkills as string[]).length > 2 && ` +${(student.technicalSkills as string[]).length - 2} more`}
                            </div>
                          )}
                          {(student.softSkills as string[] || []).length > 0 && (
                            <div className="text-sm">
                              <span className="font-medium">Soft:</span> {(student.softSkills as string[]).slice(0, 2).join(', ')}
                              {(student.softSkills as string[]).length > 2 && ` +${(student.softSkills as string[]).length - 2} more`}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm">
                          <Calendar className="h-3 w-3" />
                          {formatDate(student.appliedAt)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center gap-1 text-sm">
                            <Clock className="h-3 w-3" />
                            {formatLastLogin(student.lastLoginAt)}
                          </div>
                          <div className={`text-xs font-medium ${getActivityLevel(student.lastLoginAt).color}`}>
                            {getActivityLevel(student.lastLoginAt).label}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant={student.canSendMessages ? "default" : "secondary"}>
                            {student.canSendMessages ? "Enabled" : "Disabled"}
                          </Badge>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleToggleMessaging(student)}
                            disabled={toggleMessagingMutation.isPending}
                            className="h-6 px-2 border border-gray-300 hover:border-gray-400 focus:border-gray-500"
                            data-testid={`button-toggle-messaging-${student.id}`}
                          >
                            <Power className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onViewStudent(student)}
                            className="border border-gray-300 hover:border-gray-400 focus:border-gray-500"
                            data-testid={`button-view-${student.id}`}
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            View
                          </Button>
                          <SendNotificationModal 
                            student={student}
                            trigger={
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="border border-gray-300 hover:border-gray-400 focus:border-gray-500"
                                data-testid={`button-message-${student.id}`}
                              >
                                <MessageSquare className="h-3 w-3 mr-1" />
                                Message
                              </Button>
                            }
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* CSV Export Modal */}
      <CSVExportModal 
        isOpen={showCSVModal}
        onClose={() => setShowCSVModal(false)}
        students={filteredStudents}
      />
    </div>
  );
}