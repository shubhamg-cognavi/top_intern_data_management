import { useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Upload, User, X } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { apiRequest } from "@/lib/queryClient";

interface ManualStudentFormProps {
  onClose: () => void;
}

export default function ManualStudentForm({ onClose }: ManualStudentFormProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    graduationYear: ""
  });
  
  const [createdStudent, setCreatedStudent] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createStudentMutation = useMutation({
    mutationFn: async (studentData: any) => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/students', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(studentData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create student');
      }

      return await response.json();
    },
    onSuccess: (data) => {
      setCreatedStudent(data);
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/metrics'] });
      toast({
        title: "Student Added Successfully",
        description: `Student ${data.name} has been created with login code: ${data.otp}`,
        variant: "default",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add student",
        variant: "destructive",
      });
    },
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.name || !formData.email || !formData.phone || !formData.graduationYear) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields (Name, Email, Phone, Year of Graduation)",
        variant: "destructive",
      });
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address",
        variant: "destructive",
      });
      return;
    }

    // Prepare data for submission
    const studentData = {
      ...formData,
      phone: formData.phone.replace(/\D/g, ''), // Remove non-digits
    };

    createStudentMutation.mutate(studentData);
  };

  if (createdStudent) {
    return (
      <div className="space-y-6">
        <div className="text-center p-6 bg-green-50 border border-green-200 rounded-lg">
          <h3 className="text-lg font-semibold text-green-800 mb-2">Student Added Successfully!</h3>
          <div className="space-y-2 text-sm">
            <p><strong>Name:</strong> {createdStudent.name}</p>
            <p><strong>Email:</strong> {createdStudent.email}</p>
            <p><strong>Login Code:</strong> <span className="font-mono text-lg bg-yellow-100 px-2 py-1 rounded">{createdStudent.otp}</span></p>
          </div>
          <p className="text-xs text-green-700 mt-3">
            Share this 4-digit login code with the student for their first login.
          </p>
        </div>
        <div className="flex justify-end">
          <Button onClick={onClose} className="bg-blue-600 hover:bg-blue-700">
            Done
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Information */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="name">Name *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => handleInputChange('name', e.target.value)}
            placeholder="Full name"
            required
            data-testid="input-name"
          />
        </div>
        <div>
          <Label htmlFor="email">Email *</Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            placeholder="email@example.com"
            required
            data-testid="input-email"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="phone">Phone *</Label>
          <Input
            id="phone"
            value={formData.phone}
            onChange={(e) => handleInputChange('phone', e.target.value)}
            placeholder="Phone number"
            required
            data-testid="input-phone"
          />
        </div>
        <div>
          <Label htmlFor="graduationYear">Year of Graduation *</Label>
          <Select value={formData.graduationYear} onValueChange={(value) => handleInputChange('graduationYear', value)}>
            <SelectTrigger data-testid="select-graduation-year">
              <SelectValue placeholder="Select graduation year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2024">2024</SelectItem>
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2026">2026</SelectItem>
              <SelectItem value="2027">2027</SelectItem>
              <SelectItem value="2028">2028</SelectItem>
              <SelectItem value="2029">2029</SelectItem>
              <SelectItem value="2030">2030</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onClose} data-testid="button-cancel">
          Cancel
        </Button>
        <Button 
          type="submit" 
          disabled={createStudentMutation.isPending}
          className="bg-blue-600 hover:bg-blue-700"
          data-testid="button-add-student"
        >
          {createStudentMutation.isPending ? 'Adding...' : 'Add Student'}
        </Button>
      </div>
    </form>
  );
}