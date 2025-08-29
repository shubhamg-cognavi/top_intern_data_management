import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Edit2, Trash2, GraduationCap } from "lucide-react";

interface University {
  id: string;
  name: string;
  shortName: string;
  location: string;
  type: string;
  priority: number;
  isActive: boolean;
}

export default function UniversityManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [editingUniversity, setEditingUniversity] = useState<University | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    shortName: "",
    location: "",
    type: "university",
    priority: 100
  });
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch universities
  const { data: universities = [], isLoading } = useQuery<University[]>({
    queryKey: ['/api/universities'],
    queryFn: async () => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/universities', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch universities');
      return response.json();
    }
  });

  // Create university mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/universities', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to create university');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/universities'] });
      resetForm();
      toast({
        title: "Success",
        description: "University created successfully."
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create university.",
        variant: "destructive"
      });
    }
  });

  // Update university mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/universities/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to update university');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/universities'] });
      setEditingUniversity(null);
      resetForm();
      toast({
        title: "Success",
        description: "University updated successfully."
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update university.",
        variant: "destructive"
      });
    }
  });

  const resetForm = () => {
    setFormData({
      name: "",
      shortName: "",
      location: "",
      type: "university",
      priority: 100
    });
    setIsAddingNew(false);
    setEditingUniversity(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUniversity) {
      updateMutation.mutate({ id: editingUniversity.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (university: University) => {
    setEditingUniversity(university);
    setFormData({
      name: university.name,
      shortName: university.shortName || "",
      location: university.location || "",
      type: university.type,
      priority: university.priority
    });
    setIsAddingNew(true);
  };

  const filteredUniversities = universities.filter(university =>
    university.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    university.location?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const universityTypes = [
    { value: "university", label: "University" },
    { value: "college", label: "College" },
    { value: "institute", label: "Institute" },
    { value: "iit", label: "IIT" },
    { value: "nit", label: "NIT" },
    { value: "iiit", label: "IIIT" }
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search universities..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-64"
              data-testid="input-search-universities"
            />
          </div>
          <Badge variant="secondary">
            {filteredUniversities.length} universities
          </Badge>
        </div>
        <Button
          onClick={() => setIsAddingNew(true)}
          data-testid="button-add-university"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add University
        </Button>
      </div>

      {/* Add/Edit Form */}
      {isAddingNew && (
        <Card>
          <CardHeader>
            <CardTitle>
              {editingUniversity ? "Edit University" : "Add New University"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">University Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    data-testid="input-university-name"
                  />
                </div>
                <div>
                  <Label htmlFor="shortName">Short Name / Acronym</Label>
                  <Input
                    id="shortName"
                    value={formData.shortName}
                    onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
                    placeholder="e.g., IIT Delhi, NIT Trichy"
                    data-testid="input-university-short-name"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="City, State"
                    data-testid="input-university-location"
                  />
                </div>
                <div>
                  <Label htmlFor="type">Type</Label>
                  <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                    <SelectTrigger data-testid="select-university-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {universityTypes.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="priority">Priority (1-1000)</Label>
                  <Input
                    id="priority"
                    type="number"
                    min="1"
                    max="1000"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 100 })}
                    data-testid="input-university-priority"
                  />
                </div>
              </div>
              <div className="flex space-x-2">
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-submit-university"
                >
                  {editingUniversity ? "Update University" : "Create University"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetForm}
                  data-testid="button-cancel-university"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Universities List */}
      <div className="grid gap-4">
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">
            Loading universities...
          </div>
        ) : filteredUniversities.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            {searchTerm ? "No universities match your search." : "No universities found."}
          </div>
        ) : (
          filteredUniversities.map((university) => (
            <Card key={university.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{university.name}</h3>
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        {university.shortName && (
                          <Badge variant="outline" className="text-xs">
                            {university.shortName}
                          </Badge>
                        )}
                        {university.location && <span>{university.location}</span>}
                        <Badge variant="secondary" className="text-xs">
                          {university.type.toUpperCase()}
                        </Badge>
                        <span>Priority: {university.priority}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant={university.isActive ? "default" : "secondary"}>
                      {university.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(university)}
                      data-testid={`button-edit-university-${university.id}`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}