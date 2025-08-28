import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { type Student } from "@shared/schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { 
  Mail, 
  FileText, 
  Search, 
  CheckCircle, 
  Rocket,
  User,
  GripVertical
} from "lucide-react";

interface KanbanBoardProps {
  students: Student[];
  onUpdateStudent: () => void;
}

const columns = [
  { 
    id: 'invited', 
    title: 'Invited', 
    icon: Mail, 
    color: 'text-blue-500',
    bgColor: 'bg-blue-500/10'
  },
  { 
    id: 'applied', 
    title: 'Applied', 
    icon: FileText, 
    color: 'text-green-500',
    bgColor: 'bg-green-500/10'
  },
  { 
    id: 'under_review', 
    title: 'Under Review', 
    icon: Search, 
    color: 'text-yellow-500',
    bgColor: 'bg-yellow-500/10'
  },
  { 
    id: 'accepted', 
    title: 'Accepted', 
    icon: CheckCircle, 
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500/10'
  },
  { 
    id: 'live', 
    title: 'Live', 
    icon: Rocket, 
    color: 'text-purple-500',
    bgColor: 'bg-purple-500/10'
  },
];

export default function KanbanBoard({ students, onUpdateStudent }: KanbanBoardProps) {
  const [draggedStudent, setDraggedStudent] = useState<Student | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateStatusMutation = useMutation({
    mutationFn: async ({ studentId, status }: { studentId: string, status: string }) => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/students/${studentId}/status`, {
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
    onSuccess: (updatedStudent, variables) => {
      toast({
        title: "Status Updated",
        description: `${updatedStudent.name} moved to ${columns.find(c => c.id === variables.status)?.title}`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/metrics'] });
      onUpdateStudent();
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update student status",
        variant: "destructive",
      });
    },
  });

  const handleDragStart = (e: React.DragEvent, student: Student) => {
    setDraggedStudent(student);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, columnId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverColumn(columnId);
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDrop = (e: React.DragEvent, columnId: string) => {
    e.preventDefault();
    setDragOverColumn(null);
    
    if (draggedStudent && draggedStudent.status !== columnId) {
      updateStatusMutation.mutate({
        studentId: draggedStudent.id,
        status: columnId
      });
    }
    
    setDraggedStudent(null);
  };

  const getStudentsByStatus = (status: string) => {
    return students.filter(student => student.status === status);
  };

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground">Application Status Board</h2>
        <p className="text-muted-foreground">Drag and drop students between columns to update their status</p>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {columns.map((column) => {
          const columnStudents = getStudentsByStatus(column.id);
          const IconComponent = column.icon;
          
          return (
            <Card 
              key={column.id} 
              className={`min-h-[500px] transition-colors ${
                dragOverColumn === column.id ? 'ring-2 ring-primary' : ''
              }`}
              onDragOver={(e) => handleDragOver(e, column.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, column.id)}
              data-testid={`kanban-column-${column.id}`}
            >
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <IconComponent className={`h-5 w-5 ${column.color}`} />
                    <span className="text-foreground">{column.title}</span>
                  </div>
                  <Badge 
                    className={column.bgColor + ' ' + column.color}
                    data-testid={`badge-column-count-${column.id}`}
                  >
                    {columnStudents.length}
                  </Badge>
                </CardTitle>
              </CardHeader>
              
              <CardContent className="space-y-3">
                {columnStudents.map((student) => (
                  <Card
                    key={student.id}
                    className="cursor-move transition-all hover:shadow-md border-border bg-background"
                    draggable
                    onDragStart={(e) => handleDragStart(e, student)}
                    data-testid={`kanban-student-${student.id}`}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-foreground text-sm" data-testid={`text-kanban-student-name-${student.id}`}>
                          {student.name}
                        </h4>
                        <GripVertical className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">
                        {student.university}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {student.technicalSkills.slice(0, 2).map(skill => (
                          <Badge key={skill} variant="secondary" className="text-xs px-2 py-0">
                            {skill}
                          </Badge>
                        ))}
                        {student.technicalSkills.length > 2 && (
                          <Badge variant="outline" className="text-xs px-2 py-0">
                            +{student.technicalSkills.length - 2}
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                
                {columnStudents.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <User className="mx-auto h-8 w-8 mb-2 opacity-50" />
                    <p className="text-sm">No students</p>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
