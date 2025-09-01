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
import { Plus, Edit, Trash2, Search, Filter, Brain, Code, Users } from "lucide-react";

export default function SkillsManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState<SkillsMaster | null>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    category: "technical" as "technical" | "soft",
    subcategory: "",
    relevantCourses: [] as string[],
    relevantRoles: [] as string[],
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
    mutationFn: async (skillData: InsertSkillsMaster) => {
      return apiRequest('POST', '/api/admin/skills', skillData, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` },
      });
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Skill created successfully" });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/skills'] });
      setIsAddModalOpen(false);
      resetForm();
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

  const resetForm = () => {
    setFormData({
      name: "",
      category: "technical",
      subcategory: "",
      relevantCourses: [],
      relevantRoles: [],
    });
    setSelectedSkill(null);
  };

  const handleEdit = (skill: SkillsMaster) => {
    setSelectedSkill(skill);
    setFormData({
      name: skill.name,
      category: skill.category as "technical" | "soft",
      subcategory: skill.subcategory || "",
      relevantCourses: skill.relevantCourses || [],
      relevantRoles: skill.relevantRoles || [],
    });
    setIsEditModalOpen(true);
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

    const skillData = {
      name: formData.name.trim(),
      category: formData.category,
      subcategory: formData.subcategory.trim() || null,
      relevantCourses: formData.relevantCourses,
      relevantRoles: formData.relevantRoles,
      isActive: true,
    };

    if (selectedSkill) {
      updateSkillMutation.mutate({ id: selectedSkill.id, data: skillData });
    } else {
      createSkillMutation.mutate(skillData);
    }
  };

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

  const SkillFormModal = ({ isOpen, onClose, title }: { isOpen: boolean; onClose: () => void; title: string }) => (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="skill-name">Skill Name *</Label>
            <Input
              id="skill-name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., React, JavaScript, Communication"
              required
            />
          </div>

          <div>
            <Label htmlFor="skill-category">Category *</Label>
            <Select value={formData.category} onValueChange={(value: "technical" | "soft") => setFormData({ ...formData, category: value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="technical">Technical</SelectItem>
                <SelectItem value="soft">Soft Skills</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="skill-subcategory">Subcategory</Label>
            <Input
              id="skill-subcategory"
              value={formData.subcategory}
              onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
              placeholder="e.g., Frontend, Programming, Leadership"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={createSkillMutation.isPending || updateSkillMutation.isPending}>
              {selectedSkill ? "Update" : "Create"} Skill
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );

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
          <p className="text-muted-foreground">Manage technical and soft skills database with course mapping</p>
        </div>
        <Button onClick={() => setIsAddModalOpen(true)} data-testid="button-add-skill">
          <Plus className="mr-2 h-4 w-4" />
          Add Skill
        </Button>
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
                          onClick={() => handleEdit(skill)}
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
      <SkillFormModal
        isOpen={isAddModalOpen}
        onClose={() => { setIsAddModalOpen(false); resetForm(); }}
        title="Add New Skill"
      />
      <SkillFormModal
        isOpen={isEditModalOpen}
        onClose={() => { setIsEditModalOpen(false); resetForm(); }}
        title="Edit Skill"
      />
    </div>
  );
}