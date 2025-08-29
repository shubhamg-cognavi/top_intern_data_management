import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
      const token = localStorage.getItem('adminToken');
      const response = await apiRequest('POST', '/api/admin/skills', skillData, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      return response.json();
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
      const token = localStorage.getItem('adminToken');
      const response = await apiRequest('PUT', `/api/admin/skills/${id}`, data, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      return response.json();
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
      const token = localStorage.getItem('adminToken');
      const response = await apiRequest('DELETE', `/api/admin/skills/${id}`, null, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      return response.json();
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
                         (skill.subcategory && skill.subcategory.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = categoryFilter === "all" || skill.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const skillStats = {
    total: skills.length,
    technical: skills.filter(s => s.category === "technical").length,
    soft: skills.filter(s => s.category === "soft").length,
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
                <p className="text-sm font-medium">Technical</p>
                <p className="text-2xl font-bold">{skillStats.technical}</p>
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
            placeholder="Search skills by name or subcategory..."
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
            <SelectItem value="technical">Technical</SelectItem>
            <SelectItem value="soft">Soft Skills</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Skills List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Skills Database ({filteredSkills.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredSkills.length === 0 ? (
            <Alert>
              <AlertDescription>
                {searchTerm || categoryFilter !== "all" 
                  ? "No skills match your search criteria."
                  : "No skills found. Create your first skill to get started."
                }
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-3">
              {filteredSkills.map((skill) => (
                <div
                  key={skill.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                >
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <h4 className="font-medium">{skill.name}</h4>
                      <Badge variant={skill.category === "technical" ? "default" : "secondary"}>
                        {skill.category}
                      </Badge>
                      {skill.subcategory && (
                        <Badge variant="outline">{skill.subcategory}</Badge>
                      )}
                      {!skill.isActive && (
                        <Badge variant="destructive">Inactive</Badge>
                      )}
                    </div>
                    {((skill.relevantCourses?.length ?? 0) > 0 || (skill.relevantRoles?.length ?? 0) > 0) && (
                      <div className="mt-2 text-sm text-muted-foreground">
                        {(skill.relevantCourses?.length ?? 0) > 0 && (
                          <span>Courses: {skill.relevantCourses?.length ?? 0}</span>
                        )}
                        {(skill.relevantRoles?.length ?? 0) > 0 && (
                          <span className="ml-4">Roles: {skill.relevantRoles?.length ?? 0}</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(skill)}
                      data-testid={`button-edit-skill-${skill.id}`}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteSkillMutation.mutate(skill.id)}
                      disabled={deleteSkillMutation.isPending}
                      data-testid={`button-delete-skill-${skill.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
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