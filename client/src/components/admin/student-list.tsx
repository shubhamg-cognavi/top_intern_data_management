import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type Student } from "@shared/schema";
import { Search, User } from "lucide-react";

interface StudentListProps {
  students: Student[];
  onSelectStudent: (student: Student) => void;
}

const statusColors = {
  invited: "bg-blue-500/10 text-blue-600",
  applied: "bg-green-500/10 text-green-600", 
  under_review: "bg-yellow-500/10 text-yellow-600",
  accepted: "bg-emerald-500/10 text-emerald-600",
  live: "bg-purple-500/10 text-purple-600"
};

const statusLabels = {
  invited: "Invited",
  applied: "Applied",
  under_review: "Under Review", 
  accepted: "Accepted",
  live: "Live"
};

export default function StudentList({ students, onSelectStudent }: StudentListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [universityFilter, setUniversityFilter] = useState<string>("all");

  // Get unique universities for filter
  const universities = Array.from(new Set(students.map(s => s.university).filter(Boolean)));

  // Filter students
  const filteredStudents = students.filter(student => {
    const matchesSearch = !searchQuery || 
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.university.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || student.status === statusFilter;
    const matchesUniversity = universityFilter === "all" || student.university === universityFilter;

    return matchesSearch && matchesStatus && matchesUniversity;
  });

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Student Applications</CardTitle>
        
        {/* Search and Filter */}
        <div className="flex flex-col lg:flex-row gap-4 mt-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search students by name, email, or university..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-students"
            />
          </div>
          <div className="flex gap-2">
            <Select value={universityFilter} onValueChange={setUniversityFilter}>
              <SelectTrigger className="w-48" data-testid="select-filter-university">
                <SelectValue placeholder="All Universities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Universities</SelectItem>
                {universities.map(university => (
                  <SelectItem key={university} value={university}>{university}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40" data-testid="select-filter-status">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="invited">Invited</SelectItem>
                <SelectItem value="applied">Applied</SelectItem>
                <SelectItem value="under_review">Under Review</SelectItem>
                <SelectItem value="accepted">Accepted</SelectItem>
                <SelectItem value="live">Live</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="space-y-4">
          {filteredStudents.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <User className="mx-auto h-12 w-12 mb-4" />
              <p>No students found matching your criteria.</p>
            </div>
          ) : (
            filteredStudents.map((student) => (
              <Card 
                key={student.id} 
                className="cursor-pointer hover:shadow-md transition-all border-border hover:border-primary/50"
                onClick={() => onSelectStudent(student)}
                data-testid={`student-card-${student.id}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                        <User className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground" data-testid={`text-student-name-${student.id}`}>
                          {student.name}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {student.course} • {student.university} • {student.year}
                        </p>
                        <div className="flex items-center mt-2 space-x-2">
                          {student.technicalSkills.slice(0, 3).map(skill => (
                            <Badge key={skill} variant="secondary" className="text-xs">
                              {skill}
                            </Badge>
                          ))}
                          {student.technicalSkills.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{student.technicalSkills.length - 3} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge 
                        className={statusColors[student.status as keyof typeof statusColors] || "bg-gray-500/10 text-gray-600"}
                        data-testid={`badge-status-${student.id}`}
                      >
                        {statusLabels[student.status as keyof typeof statusLabels] || student.status}
                      </Badge>
                      <p className="text-xs text-muted-foreground mt-1">
                        Applied {formatDate(student.appliedAt)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
