import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Edit2, Trash2, Briefcase, MoveUp, MoveDown } from "lucide-react";

interface AvailableRole {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  isActive: boolean;
  displayOrder: number;
}

export default function AvailableRolesManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [editingRole, setEditingRole] = useState<AvailableRole | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    icon: "💼",
    category: "technical",
    displayOrder: 0
  });
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch available roles
  const { data: availableRoles = [], isLoading } = useQuery<AvailableRole[]>({
    queryKey: ['/api/admin/available-roles'],
    queryFn: async () => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/available-roles', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch available roles');
      return response.json();
    }
  });

  // Create role mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/available-roles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to create available role');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/available-roles'] });
      resetForm();
      toast({
        title: "Success",
        description: "Available role created successfully."
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create available role.",
        variant: "destructive"
      });
    }
  });

  // Update role mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/available-roles/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to update available role');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/available-roles'] });
      resetForm();
      toast({
        title: "Success",
        description: "Available role updated successfully."
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update available role.",
        variant: "destructive"
      });
    }
  });

  // Delete role mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/available-roles/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to delete available role');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/available-roles'] });
      toast({
        title: "Success",
        description: "Available role deleted successfully."
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete available role.",
        variant: "destructive"
      });
    }
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      icon: "💼",
      category: "technical",
      displayOrder: 0
    });
    setIsAddingNew(false);
    setEditingRole(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingRole) {
      updateMutation.mutate({ id: editingRole.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (role: AvailableRole) => {
    setEditingRole(role);
    setFormData({
      name: role.name,
      description: role.description || "",
      icon: role.icon || "💼",
      category: role.category,
      displayOrder: role.displayOrder
    });
    setIsAddingNew(true);
  };

  const handleDelete = (role: AvailableRole) => {
    if (confirm(`Are you sure you want to delete "${role.name}"?`)) {
      deleteMutation.mutate(role.id);
    }
  };

  // Filter roles based on search term
  const filteredRoles = availableRoles.filter(role =>
    role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    role.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    role.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const roleIcons = [
    "💼", "💻", "📊", "🎨", "📝", "🔬", "📱", "🌐", "📈", "🎯",
    "🔧", "📋", "💡", "🎵", "📸", "🏗️", "🩺", "⚖️", "🎓", "🔒"
  ];

  const categories = [
    { value: "technical", label: "Technical" },
    { value: "business", label: "Business" },
    { value: "creative", label: "Creative" },
    { value: "research", label: "Research" }
  ];

  return (
    <div className="space-y-6">
      {/* Header with search and add button */}
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Briefcase className="h-5 w-5 text-purple-600" />
            <h2 className="text-lg font-semibold">Available Roles Management</h2>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search roles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-64"
              data-testid="input-search-roles"
            />
          </div>
        </div>
        <Button 
          onClick={() => setIsAddingNew(true)}
          className="bg-purple-600 hover:bg-purple-700 text-white"
          data-testid="button-add-role"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Role
        </Button>
      </div>

      {/* Add/Edit Form */}
      {isAddingNew && (
        <Card>
          <CardHeader>
            <CardTitle>
              {editingRole ? "Edit Available Role" : "Add New Available Role"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Role Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Software Development"
                    required
                    data-testid="input-role-name"
                  />
                </div>
                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger data-testid="select-role-category">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(category => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div>
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of this role"
                  data-testid="input-role-description"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="icon">Icon</Label>
                  <Select
                    value={formData.icon}
                    onValueChange={(value) => setFormData({ ...formData, icon: value })}
                  >
                    <SelectTrigger data-testid="select-role-icon">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {roleIcons.map(icon => (
                        <SelectItem key={icon} value={icon}>
                          <span className="text-lg mr-2">{icon}</span>
                          {icon}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="displayOrder">Display Order</Label>
                  <Input
                    id="displayOrder"
                    type="number"
                    value={formData.displayOrder}
                    onChange={(e) => setFormData({ ...formData, displayOrder: parseInt(e.target.value) || 0 })}
                    placeholder="0"
                    data-testid="input-display-order"
                  />
                </div>
              </div>

              <div className="flex space-x-2">
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-submit-role"
                >
                  {editingRole ? "Update Role" : "Create Role"}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={resetForm}
                  data-testid="button-cancel-role"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Roles List */}
      <div className="space-y-4">
        <div className="text-sm text-gray-600">
          {filteredRoles.length} of {availableRoles.length} roles
        </div>
        
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="text-gray-500">Loading available roles...</div>
          </div>
        ) : (
          filteredRoles.map((role) => (
            <Card key={role.id} className="transition-all hover:shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <span className="text-2xl">{role.icon}</span>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="font-semibold">{role.name}</h3>
                        <Badge 
                          variant={role.category === 'technical' ? 'default' : 
                                 role.category === 'business' ? 'secondary' :
                                 role.category === 'creative' ? 'outline' : 'destructive'}
                        >
                          {role.category}
                        </Badge>
                        <Badge variant="outline">Order: {role.displayOrder}</Badge>
                      </div>
                      {role.description && (
                        <p className="text-sm text-gray-600 mt-1">{role.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(role)}
                      data-testid={`button-edit-role-${role.id}`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(role)}
                      className="hover:bg-red-50 hover:border-red-200"
                      data-testid={`button-delete-role-${role.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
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