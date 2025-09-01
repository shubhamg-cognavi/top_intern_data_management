import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { type SkillsMaster, type InsertSkillsMaster, type UpdateSkillsMaster } from "@shared/schema";
import { Plus, Edit, Trash2, Search, Filter, Brain, Code, Users, Upload } from "lucide-react";

export default function SkillsManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCsvUploadModalOpen, setIsCsvUploadModalOpen] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState<SkillsMaster | null>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Form state for manual skill creation
  const [formData, setFormData] = useState({
    name: "",
    category: "Technology" as "Technology" | "Soft Skill" | "Hard Skill",
    skillType: "",
    description: "",
    marketDemand: "Medium" as "High" | "Medium" | "Low",
    verified: false,
  });

  // Fetch skills
  const { data: skills = [], isLoading } = useQuery<SkillsMaster[]>({
    queryKey: ['/api/admin/skills'],
    queryFn: async () => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/skills', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch skills: ${response.statusText}`);
      }
      
      return response.json();
    },
    retry: false,
  });

  // Fetch courses for mapping
  const { data: courses = [] } = useQuery({
    queryKey: ['/api/courses'],
    retry: false,
  });

  // Create skill mutation
  const createSkillMutation = useMutation({
    mutationFn: async (skillData: any) => {
      const token = localStorage.getItem('adminToken');
      return apiRequest('/api/admin/skills', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: skillData.name,
          category: skillData.category,
          skillType: skillData.skillType || null,
          description: skillData.description || null,
          marketDemand: skillData.marketDemand || null,
          verified: skillData.verified || false,
          isActive: true,
          aliases: [],
          parentSkill: null,
          childSkills: [],
          ecosystem: [],
          careerPaths: [],
          relevantCourses: [],
          relevantRoles: [],
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/skills'] });
      setIsAddModalOpen(false);
      resetForm();
      toast({
        title: "Success",
        description: "Skill created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create skill",
        variant: "destructive",
      });
    },
  });

  // Update skill mutation
  const updateSkillMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateSkillsMaster }) => {
      return apiRequest('PUT', `/api/admin/skills/${id}`, data, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` },
      });
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Skill updated successfully" });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/skills'] });
      setIsEditModalOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update skill",
        variant: "destructive",
      });
    },
  });

  // Delete skill mutation
  const deleteSkillMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest('DELETE', `/api/admin/skills/${id}`, null, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` },
      });
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Skill deleted successfully" });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/skills'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete skill",
        variant: "destructive",
      });
    },
  });

  const handleViewSkill = (skill: SkillsMaster) => {
    setSelectedSkill(skill);
    setIsEditModalOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      category: "Technology",
      skillType: "",
      description: "",
      marketDemand: "Medium",
      verified: false,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Skill name is required",
        variant: "destructive",
      });
      return;
    }

    createSkillMutation.mutate(formData);
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      csvUploadMutation.mutate(file);
    }
  };

  // CSV Upload mutation
  const csvUploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const token = localStorage.getItem('adminToken');
      const formData = new FormData();
      formData.append('csvFile', file);
      
      const response = await fetch('/api/admin/skills/upload-csv', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/skills'] });
      setIsCsvUploadModalOpen(false);
      toast({
        title: "Success",
        description: `Successfully uploaded ${data.count || 0} skills from CSV`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to upload CSV",
        variant: "destructive",
      });
    },
  });


  // Filter skills
  const filteredSkills = skills.filter(skill => {
    const matchesSearch = skill.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (skill.description && skill.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (skill.skillType && skill.skillType.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = categoryFilter === "all" || skill.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const skillStats = {
    total: skills.length,
    technology: skills.filter(s => s.category === "Technology").length,
    soft: skills.filter(s => s.category === "Soft Skill").length,
    hard: skills.filter(s => s.category === "Hard Skill").length,
    active: skills.filter(s => s.isActive).length,
  };

  const SkillViewModal = ({ isOpen, onClose, skill }: { isOpen: boolean; onClose: () => void; skill: SkillsMaster | null }) => {
    if (!skill) return null;
    
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>{skill.name}</span>
              <Badge variant={skill.verified ? "default" : "outline"} className="text-xs">
                {skill.verified ? "✓ Verified" : "Unverified"}
              </Badge>
              <Badge variant={skill.isActive ? "default" : "secondary"} className="text-xs">
                {skill.isActive ? "Active" : "Inactive"}
              </Badge>
            </DialogTitle>
          </DialogHeader>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-semibold text-muted-foreground">MASTER ID</Label>
                <p className="text-sm font-mono bg-muted p-2 rounded">{skill.masterId || 'N/A'}</p>
              </div>
              
              <div>
                <Label className="text-sm font-semibold text-muted-foreground">DESCRIPTION</Label>
                <p className="text-sm leading-relaxed">{skill.description || 'No description available'}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-semibold text-muted-foreground">CATEGORY</Label>
                  <div className="mt-1">
                    <Badge variant={skill.category === 'Technology' ? 'default' : skill.category === 'Soft Skill' ? 'secondary' : 'outline'} className="text-xs">
                      {skill.category === 'Technology' && <Code className="mr-1 h-3 w-3" />}
                      {skill.category === 'Soft Skill' && <Users className="mr-1 h-3 w-3" />}
                      {skill.category === 'Hard Skill' && <Brain className="mr-1 h-3 w-3" />}
                      {skill.category}
                    </Badge>
                  </div>
                </div>
                
                <div>
                  <Label className="text-sm font-semibold text-muted-foreground">SKILL TYPE</Label>
                  <p className="text-sm">{skill.skillType || 'N/A'}</p>
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-semibold text-muted-foreground">MARKET DEMAND</Label>
                <div className="mt-1">
                  <Badge 
                    variant={skill.marketDemand === 'High' ? 'default' : skill.marketDemand === 'Medium' ? 'secondary' : 'outline'} 
                    className="text-xs"
                  >
                    {skill.marketDemand || 'N/A'}
                  </Badge>
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-semibold text-muted-foreground">ALIASES</Label>
                <div className="flex flex-wrap gap-1 mt-1">
                  {skill.aliases && skill.aliases.length > 0 ? (
                    skill.aliases.map((alias, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {alias}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No aliases</p>
                  )}
                </div>
              </div>
            </div>

            {/* Relationships & Ecosystem */}
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-semibold text-muted-foreground">PARENT SKILL</Label>
                <p className="text-sm">{skill.parentSkill || 'None'}</p>
              </div>
              
              <div>
                <Label className="text-sm font-semibold text-muted-foreground">CHILD SKILLS</Label>
                <div className="flex flex-wrap gap-1 mt-1">
                  {skill.childSkills && skill.childSkills.length > 0 ? (
                    skill.childSkills.map((childSkill, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {childSkill}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No child skills</p>
                  )}
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-semibold text-muted-foreground">ECOSYSTEM</Label>
                <div className="flex flex-wrap gap-1 mt-1">
                  {skill.ecosystem && skill.ecosystem.length > 0 ? (
                    skill.ecosystem.map((tech, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {tech}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No ecosystem data</p>
                  )}
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-semibold text-muted-foreground">CAREER PATHS</Label>
                <div className="space-y-1 mt-1">
                  {skill.careerPaths && skill.careerPaths.length > 0 ? (
                    skill.careerPaths.map((path, index) => (
                      <div key={index} className="text-sm bg-muted/50 p-2 rounded">
                        {path}
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No career paths</p>
                  )}
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-semibold text-muted-foreground">RELEVANT COURSES</Label>
                <p className="text-sm">{skill.relevantCourses?.length || 0} courses</p>
              </div>
              
              <div>
                <Label className="text-sm font-semibold text-muted-foreground">RELEVANT ROLES</Label>
                <p className="text-sm">{skill.relevantRoles?.length || 0} roles</p>
              </div>
              
              {skill.createdAt && (
                <div>
                  <Label className="text-sm font-semibold text-muted-foreground">CREATED</Label>
                  <p className="text-sm">{new Date(skill.createdAt).toLocaleDateString()}</p>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex justify-end pt-4">
            <Button onClick={onClose}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Skills Master</h2>
          <p className="text-muted-foreground">Comprehensive skills database from external taxonomy with detailed metadata</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setIsAddModalOpen(true)} data-testid="button-add-skill">
            <Plus className="mr-2 h-4 w-4" />
            Add Skill
          </Button>
          <Button onClick={() => setIsCsvUploadModalOpen(true)} variant="outline" data-testid="button-csv-upload">
            <Upload className="mr-2 h-4 w-4" />
            Upload CSV
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Brain className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium">Total Skills</p>
                <p className="text-2xl font-bold">{skillStats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Code className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-medium">Technology</p>
                <p className="text-2xl font-bold">{skillStats.technology}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm font-medium">Soft Skills</p>
                <p className="text-2xl font-bold">{skillStats.soft}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Brain className="h-5 w-5 text-purple-600" />
              <div>
                <p className="text-sm font-medium">Hard Skills</p>
                <p className="text-2xl font-bold">{skillStats.hard}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Filter className="h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-2xl font-bold">{skillStats.active}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search skills by name, description, or type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
            data-testid="input-search-skills"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="Technology">Technology</SelectItem>
            <SelectItem value="Soft Skill">Soft Skills</SelectItem>
            <SelectItem value="Hard Skill">Hard Skills</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Skills Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Skills Database ({filteredSkills.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[250px] pl-6">Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Market Demand</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right pr-6">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSkills.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    <div className="text-muted-foreground">
                      {searchTerm || categoryFilter !== "all" 
                        ? "No skills match your search criteria."
                        : "No skills found. Create your first skill to get started."
                      }
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredSkills.map((skill) => (
                  <TableRow key={skill.id} className="h-14 hover:bg-muted/50">
                    <TableCell className="font-medium py-2 pl-6">
                      <div>
                        <div className="font-semibold text-sm">{skill.name}</div>
                        {skill.description && (
                          <div className="text-xs text-muted-foreground truncate max-w-[200px]">
                            {skill.description}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="py-2">
                      <Badge variant={skill.category === 'Technology' ? 'default' : skill.category === 'Soft Skill' ? 'secondary' : 'outline'} className="text-xs">
                        {skill.category === 'Technology' ? (
                          <Code className="mr-1 h-3 w-3" />
                        ) : skill.category === 'Soft Skill' ? (
                          <Users className="mr-1 h-3 w-3" />
                        ) : (
                          <Brain className="mr-1 h-3 w-3" />
                        )}
                        {skill.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-2">
                      {skill.skillType && (
                        <Badge variant="outline" className="text-xs">
                          {skill.skillType}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="py-2">
                      {skill.marketDemand && (
                        <Badge 
                          variant={skill.marketDemand === 'High' ? 'default' : skill.marketDemand === 'Medium' ? 'secondary' : 'outline'} 
                          className="text-xs"
                        >
                          {skill.marketDemand}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="py-2">
                      <Badge variant={skill.verified ? "default" : "outline"} className="text-xs">
                        {skill.verified ? "✓ Verified" : "Unverified"}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-2">
                      <Badge variant={skill.isActive ? "default" : "secondary"} className="text-xs">
                        {skill.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right py-2 pr-6">
                      <div className="flex justify-end space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewSkill(skill)}
                          data-testid={`button-edit-${skill.name.toLowerCase().replace(/\s+/g, '-')}`}
                          className="h-8 w-8 p-0"
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteSkillMutation.mutate(skill.id)}
                          disabled={deleteSkillMutation.isPending}
                          data-testid={`button-delete-${skill.name.toLowerCase().replace(/\s+/g, '-')}`}
                          className="h-8 w-8 p-0"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Modals */}
      <SkillViewModal
        isOpen={isEditModalOpen}
        onClose={() => { setIsEditModalOpen(false); setSelectedSkill(null); }}
        skill={selectedSkill}
      />
      
      {/* Add Skill Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Skill</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="skill-name">Skill Name *</Label>
              <Input
                id="skill-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., React, Communication, Data Analysis"
                required
              />
            </div>

            <div>
              <Label htmlFor="skill-category">Category *</Label>
              <Select value={formData.category} onValueChange={(value: "Technology" | "Soft Skill" | "Hard Skill") => setFormData({ ...formData, category: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Technology">Technology</SelectItem>
                  <SelectItem value="Soft Skill">Soft Skills</SelectItem>
                  <SelectItem value="Hard Skill">Hard Skills</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="skill-type">Skill Type</Label>
              <Input
                id="skill-type"
                value={formData.skillType}
                onChange={(e) => setFormData({ ...formData, skillType: e.target.value })}
                placeholder="e.g., Programming Language, Framework, Tool"
              />
            </div>

            <div>
              <Label htmlFor="skill-description">Description</Label>
              <Input
                id="skill-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of the skill"
              />
            </div>

            <div>
              <Label htmlFor="market-demand">Market Demand</Label>
              <Select value={formData.marketDemand} onValueChange={(value: "High" | "Medium" | "Low") => setFormData({ ...formData, marketDemand: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="verified"
                checked={formData.verified}
                onChange={(e) => setFormData({ ...formData, verified: e.target.checked })}
                className="rounded border-gray-300"
              />
              <Label htmlFor="verified">Mark as verified</Label>
            </div>

            <div className="flex justify-end space-x-2 pt-4">
              <Button type="button" variant="outline" onClick={() => { setIsAddModalOpen(false); resetForm(); }}>
                Cancel
              </Button>
              <Button type="submit" disabled={createSkillMutation.isPending}>
                Create Skill
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* CSV Upload Modal */}
      <Dialog open={isCsvUploadModalOpen} onOpenChange={setIsCsvUploadModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload Skills CSV</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>CSV Schema Requirements:</Label>
              <div className="bg-muted p-3 rounded text-sm space-y-1 mt-2">
                <p><strong>Required columns:</strong> name, category</p>
                <p><strong>Optional columns:</strong> skillType, description, marketDemand, verified, aliases, parentSkill, childSkills, ecosystem, careerPaths</p>
                <p><strong>Categories:</strong> Technology, Soft Skill, Hard Skill</p>
                <p><strong>Market Demand:</strong> High, Medium, Low</p>
                <p><strong>Verified:</strong> true/false</p>
                <p><strong>Arrays:</strong> Use JSON format for aliases, childSkills, ecosystem, careerPaths</p>
              </div>
            </div>
            
            <div>
              <Label htmlFor="csv-upload">Select CSV File</Label>
              <Input
                id="csv-upload"
                type="file"
                accept=".csv"
                onChange={handleCsvUpload}
                disabled={csvUploadMutation.isPending}
              />
            </div>
            
            {csvUploadMutation.isPending && (
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                <span className="text-sm">Uploading...</span>
              </div>
            )}

            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" onClick={() => setIsCsvUploadModalOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}