import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Trophy, Star, MessageCircle, Save, Award, TrendingUp } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { type Student } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface RankingData {
  overallRank: number;
  qualificationScore: number;
  isQualified: boolean;
  positionRankings: Array<{
    position: string;
    rank: number;
    isTopHundred: boolean;
  }>;
  improvementAreas: Array<{
    area: string;
    category: 'hard_skills' | 'soft_skills' | 'experience' | 'portfolio' | 'assessment';
    description: string;
    priority: 'high' | 'medium' | 'low';
  }>;
}

const positions = [
  'Software Development',
  'Data Analytics', 
  'UI/UX Design',
  'Digital Marketing',
  'Product Management',
  'Business Development',
  'Content Writing',
  'Graphic Design',
  'HR & Operations',
  'Sales & Marketing'
];

interface RankingManagementProps {
  selectedStudent?: Student | null;
}

export default function RankingManagement({ selectedStudent: preSelectedStudent }: RankingManagementProps = {}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [rankingFormData, setRankingFormData] = useState<RankingData>({
    overallRank: 1,
    qualificationScore: 0,
    isQualified: false,
    positionRankings: [],
    improvementAreas: []
  });
  const [newImprovementArea, setNewImprovementArea] = useState({
    area: '',
    category: 'hard_skills' as const,
    description: '',
    priority: 'medium' as const
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Auto-select student when passed as prop
  useEffect(() => {
    if (preSelectedStudent) {
      handleStudentSelect(preSelectedStudent);
    }
  }, [preSelectedStudent]);

  const { data: students = [], isLoading } = useQuery<Student[]>({
    queryKey: ['/api/students'],
  });

  // Filter students based on search
  const filteredStudents = students.filter((student) => {
    const matchesSearch = !searchQuery || 
      student.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.university?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  // Update student ranking mutation
  const updateRankingMutation = useMutation({
    mutationFn: async ({ studentId, rankingData }: { studentId: string; rankingData: RankingData }) => {
      const token = localStorage.getItem('adminToken');
      return await apiRequest('PATCH', `/api/admin/students/${studentId}/ranking`, rankingData, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
    },
    onSuccess: () => {
      toast({
        title: "Ranking Updated",
        description: "Student ranking and feedback have been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
      setSelectedStudent(null);
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update student ranking.",
        variant: "destructive",
      });
    },
  });

  const handleStudentSelect = (student: Student) => {
    setSelectedStudent(student);
    setRankingFormData({
      overallRank: student.overallRank || 1,
      qualificationScore: student.qualificationScore || 0,
      isQualified: student.isQualified || false,
      positionRankings: student.positionRankings || [],
      improvementAreas: student.improvementAreas || []
    });
  };

  const handleAddPositionRanking = () => {
    setRankingFormData(prev => ({
      ...prev,
      positionRankings: [
        ...prev.positionRankings,
        { position: positions[0], rank: 1, isTopHundred: false }
      ]
    }));
  };

  const handleUpdatePositionRanking = (index: number, field: string, value: any) => {
    setRankingFormData(prev => ({
      ...prev,
      positionRankings: prev.positionRankings.map((ranking, i) => 
        i === index ? { ...ranking, [field]: value } : ranking
      )
    }));
  };

  const handleRemovePositionRanking = (index: number) => {
    setRankingFormData(prev => ({
      ...prev,
      positionRankings: prev.positionRankings.filter((_, i) => i !== index)
    }));
  };

  const handleAddImprovementArea = () => {
    if (!newImprovementArea.area || !newImprovementArea.description) {
      toast({
        title: "Missing Information",
        description: "Please fill in both area and description.",
        variant: "destructive",
      });
      return;
    }

    setRankingFormData(prev => ({
      ...prev,
      improvementAreas: [...prev.improvementAreas, newImprovementArea]
    }));

    setNewImprovementArea({
      area: '',
      category: 'hard_skills',
      description: '',
      priority: 'medium'
    });
  };

  const handleRemoveImprovementArea = (index: number) => {
    setRankingFormData(prev => ({
      ...prev,
      improvementAreas: prev.improvementAreas.filter((_, i) => i !== index)
    }));
  };

  const handleSaveRanking = () => {
    if (!selectedStudent) return;
    
    updateRankingMutation.mutate({
      studentId: selectedStudent.id,
      rankingData: rankingFormData
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Trophy className="h-5 w-5 text-yellow-500" />
            <span>Student Ranking & Expert Feedback</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Search */}
            <div className="flex items-center space-x-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search students by name, email, or university..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Students Table */}
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Current Rank</TableHead>
                    <TableHead>Qualification Score</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell className="flex items-center space-x-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={student.profilePhoto || ""} />
                          <AvatarFallback>{student.name?.charAt(0) || 'S'}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{student.name}</p>
                          <p className="text-sm text-muted-foreground">{student.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            student.isQualified 
                              ? 'bg-green-500/10 text-green-600' 
                              : 'bg-orange-500/10 text-orange-600'
                          }
                        >
                          {student.isQualified ? 'Qualified' : 'Not Qualified'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <TrendingUp className="h-4 w-4 text-blue-500" />
                          <span>{student.overallRank || 'Unranked'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {student.qualificationScore || 0}/100
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              size="sm" 
                              onClick={() => handleStudentSelect(student)}
                            >
                              <Star className="h-4 w-4 mr-1" />
                              Rank
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle>Rank Student: {selectedStudent?.name}</DialogTitle>
                              <DialogDescription>
                                Set overall ranking, position-specific rankings, and provide expert feedback.
                              </DialogDescription>
                            </DialogHeader>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* Overall Ranking */}
                              <Card>
                                <CardHeader>
                                  <CardTitle className="text-lg">Overall Ranking</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                  <div>
                                    <Label htmlFor="overall-rank">Overall Rank (1-5090)</Label>
                                    <Input
                                      id="overall-rank"
                                      type="number"
                                      min="1"
                                      max="5090"
                                      value={rankingFormData.overallRank}
                                      onChange={(e) => setRankingFormData(prev => ({
                                        ...prev,
                                        overallRank: parseInt(e.target.value) || 1
                                      }))}
                                    />
                                  </div>
                                  <div>
                                    <Label htmlFor="qualification-score">Qualification Score (0-100)</Label>
                                    <Input
                                      id="qualification-score"
                                      type="number"
                                      min="0"
                                      max="100"
                                      value={rankingFormData.qualificationScore}
                                      onChange={(e) => setRankingFormData(prev => ({
                                        ...prev,
                                        qualificationScore: parseInt(e.target.value) || 0
                                      }))}
                                    />
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <input
                                      type="checkbox"
                                      id="is-qualified"
                                      checked={rankingFormData.isQualified}
                                      onChange={(e) => setRankingFormData(prev => ({
                                        ...prev,
                                        isQualified: e.target.checked
                                      }))}
                                    />
                                    <Label htmlFor="is-qualified">Qualified for Internship Program</Label>
                                  </div>
                                </CardContent>
                              </Card>

                              {/* Position Rankings */}
                              <Card>
                                <CardHeader>
                                  <CardTitle className="text-lg flex items-center justify-between">
                                    Position Rankings
                                    <Button size="sm" onClick={handleAddPositionRanking}>
                                      Add Position
                                    </Button>
                                  </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                  {rankingFormData.positionRankings.map((ranking, index) => (
                                    <div key={index} className="p-3 border rounded-lg space-y-2">
                                      <Select
                                        value={ranking.position}
                                        onValueChange={(value) => handleUpdatePositionRanking(index, 'position', value)}
                                      >
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {positions.map((position) => (
                                            <SelectItem key={position} value={position}>
                                              {position}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                      <div className="flex items-center space-x-2">
                                        <Input
                                          type="number"
                                          placeholder="Rank"
                                          value={ranking.rank}
                                          onChange={(e) => handleUpdatePositionRanking(index, 'rank', parseInt(e.target.value) || 1)}
                                          className="flex-1"
                                        />
                                        <div className="flex items-center space-x-1">
                                          <input
                                            type="checkbox"
                                            checked={ranking.isTopHundred}
                                            onChange={(e) => handleUpdatePositionRanking(index, 'isTopHundred', e.target.checked)}
                                          />
                                          <span className="text-sm">Top 100</span>
                                        </div>
                                        <Button
                                          size="sm"
                                          variant="destructive"
                                          onClick={() => handleRemovePositionRanking(index)}
                                        >
                                          Remove
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </CardContent>
                              </Card>
                            </div>

                            {/* Improvement Areas / Expert Feedback */}
                            <Card className="col-span-full">
                              <CardHeader>
                                <CardTitle className="text-lg flex items-center space-x-2">
                                  <MessageCircle className="h-5 w-5" />
                                  <span>Expert Feedback & Improvement Areas</span>
                                </CardTitle>
                              </CardHeader>
                              <CardContent className="space-y-4">
                                {/* Add new improvement area */}
                                <div className="p-4 border rounded-lg bg-muted/20">
                                  <h4 className="font-medium mb-3">Add Improvement Area</h4>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div>
                                      <Label>Area Name</Label>
                                      <Input
                                        placeholder="e.g., Technical Portfolio"
                                        value={newImprovementArea.area}
                                        onChange={(e) => setNewImprovementArea(prev => ({
                                          ...prev,
                                          area: e.target.value
                                        }))}
                                      />
                                    </div>
                                    <div>
                                      <Label>Category</Label>
                                      <Select
                                        value={newImprovementArea.category}
                                        onValueChange={(value) => setNewImprovementArea(prev => ({
                                          ...prev,
                                          category: value as any
                                        }))}
                                      >
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="hard_skills">Hard Skills</SelectItem>
                                          <SelectItem value="soft_skills">Soft Skills</SelectItem>
                                          <SelectItem value="experience">Experience</SelectItem>
                                          <SelectItem value="portfolio">Portfolio</SelectItem>
                                          <SelectItem value="assessment">Assessment</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    <div>
                                      <Label>Priority</Label>
                                      <Select
                                        value={newImprovementArea.priority}
                                        onValueChange={(value) => setNewImprovementArea(prev => ({
                                          ...prev,
                                          priority: value as any
                                        }))}
                                      >
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="high">High</SelectItem>
                                          <SelectItem value="medium">Medium</SelectItem>
                                          <SelectItem value="low">Low</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    <div className="md:col-span-2">
                                      <Label>Description</Label>
                                      <Textarea
                                        placeholder="Provide detailed feedback and suggestions..."
                                        value={newImprovementArea.description}
                                        onChange={(e) => setNewImprovementArea(prev => ({
                                          ...prev,
                                          description: e.target.value
                                        }))}
                                      />
                                    </div>
                                    <div className="md:col-span-2">
                                      <Button onClick={handleAddImprovementArea}>
                                        Add Feedback
                                      </Button>
                                    </div>
                                  </div>
                                </div>

                                {/* Existing improvement areas */}
                                <div className="space-y-3">
                                  {rankingFormData.improvementAreas.map((area, index) => (
                                    <div key={index} className="p-3 border rounded-lg">
                                      <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                          <div className="flex items-center space-x-2 mb-2">
                                            <h5 className="font-medium">{area.area}</h5>
                                            <Badge variant="outline">{area.category.replace('_', ' ')}</Badge>
                                            <Badge 
                                              className={
                                                area.priority === 'high' ? 'bg-red-500/10 text-red-600' :
                                                area.priority === 'medium' ? 'bg-yellow-500/10 text-yellow-600' :
                                                'bg-blue-500/10 text-blue-600'
                                              }
                                            >
                                              {area.priority}
                                            </Badge>
                                          </div>
                                          <p className="text-sm text-muted-foreground">{area.description}</p>
                                        </div>
                                        <Button
                                          size="sm"
                                          variant="destructive"
                                          onClick={() => handleRemoveImprovementArea(index)}
                                        >
                                          Remove
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>

                            {/* Save Button */}
                            <div className="flex justify-end space-x-2">
                              <Button
                                onClick={handleSaveRanking}
                                disabled={updateRankingMutation.isPending}
                                className="flex items-center space-x-2"
                              >
                                <Save className="h-4 w-4" />
                                <span>
                                  {updateRankingMutation.isPending ? 'Saving...' : 'Save Ranking'}
                                </span>
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}