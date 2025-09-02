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
    university: "",
    degree: "",
    course: "",
    year: "",
    internshipRole: "",
    internshipMode: "",
    internshipCity: "",
    internshipDuration: "",
    stipendExpectation: "",
    status: "invited"
  });
  
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createStudentMutation = useMutation({
    mutationFn: async (studentData: any) => {
      const formDataToSend = new FormData();
      
      // Add all student data
      Object.keys(studentData).forEach(key => {
        if (studentData[key] !== "" && studentData[key] !== null) {
          formDataToSend.append(key, studentData[key]);
        }
      });
      
      // Add photo if provided
      if (photoFile) {
        formDataToSend.append('photo', photoFile);
      }

      return apiRequest("/api/admin/students", {
        method: "POST",
        body: formDataToSend,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/metrics'] });
      toast({
        title: "Student Added",
        description: "Student has been successfully added to the system.",
        variant: "default",
      });
      onClose();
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

  const handlePhotoSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Invalid File",
          description: "Please select an image file",
          variant: "destructive",
        });
        return;
      }

      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: "Please select an image smaller than 5MB",
          variant: "destructive",
        });
        return;
      }

      setPhotoFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.name || !formData.email || !formData.phone || !formData.university) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields (Name, Email, Phone, University)",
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
      stipendExpectation: formData.stipendExpectation ? parseInt(formData.stipendExpectation) : null,
      phone: formData.phone.replace(/\D/g, ''), // Remove non-digits
    };

    createStudentMutation.mutate(studentData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Photo Upload Section */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <Avatar className="w-20 h-20">
            {photoPreview ? (
              <AvatarImage src={photoPreview} alt="Student photo" />
            ) : (
              <AvatarFallback className="bg-gray-100">
                <User className="w-8 h-8 text-gray-400" />
              </AvatarFallback>
            )}
          </Avatar>
          {photoPreview && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full p-0"
              onClick={removePhoto}
            >
              <X className="w-3 h-3" />
            </Button>
          )}
        </div>
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            {photoFile ? 'Change Photo' : 'Upload Photo'}
          </Button>
          <p className="text-xs text-gray-500 mt-1">
            Max 5MB, JPG/PNG only
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoSelect}
            className="hidden"
          />
        </div>
      </div>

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
          />
        </div>
        <div>
          <Label htmlFor="university">University *</Label>
          <Input
            id="university"
            value={formData.university}
            onChange={(e) => handleInputChange('university', e.target.value)}
            placeholder="University name"
            required
          />
        </div>
      </div>

      {/* Academic Information */}
      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label htmlFor="degree">Degree</Label>
          <Input
            id="degree"
            value={formData.degree}
            onChange={(e) => handleInputChange('degree', e.target.value)}
            placeholder="e.g., B.Tech, BCA"
          />
        </div>
        <div>
          <Label htmlFor="course">Course</Label>
          <Input
            id="course"
            value={formData.course}
            onChange={(e) => handleInputChange('course', e.target.value)}
            placeholder="e.g., Computer Science"
          />
        </div>
        <div>
          <Label htmlFor="year">Year</Label>
          <Select value={formData.year} onValueChange={(value) => handleInputChange('year', value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1st Year">1st Year</SelectItem>
              <SelectItem value="2nd Year">2nd Year</SelectItem>
              <SelectItem value="3rd Year">3rd Year</SelectItem>
              <SelectItem value="4th Year">4th Year</SelectItem>
              <SelectItem value="Final Year">Final Year</SelectItem>
              <SelectItem value="Recent Graduate">Recent Graduate</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Internship Preferences */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="internshipRole">Preferred Role</Label>
          <Input
            id="internshipRole"
            value={formData.internshipRole}
            onChange={(e) => handleInputChange('internshipRole', e.target.value)}
            placeholder="e.g., Software Developer"
          />
        </div>
        <div>
          <Label htmlFor="internshipMode">Work Mode</Label>
          <Select value={formData.internshipMode} onValueChange={(value) => handleInputChange('internshipMode', value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Remote">Remote</SelectItem>
              <SelectItem value="On-site">On-site</SelectItem>
              <SelectItem value="Hybrid">Hybrid</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label htmlFor="internshipCity">Preferred City</Label>
          <Input
            id="internshipCity"
            value={formData.internshipCity}
            onChange={(e) => handleInputChange('internshipCity', e.target.value)}
            placeholder="e.g., Goa, Mumbai"
          />
        </div>
        <div>
          <Label htmlFor="internshipDuration">Duration</Label>
          <Select value={formData.internshipDuration} onValueChange={(value) => handleInputChange('internshipDuration', value)}>
            <SelectTrigger>
              <SelectValue placeholder="Duration" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3 months">3 months</SelectItem>
              <SelectItem value="6 months">6 months</SelectItem>
              <SelectItem value="12 months">12 months</SelectItem>
              <SelectItem value="Full-time">Full-time</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="stipendExpectation">Stipend Expectation</Label>
          <Input
            id="stipendExpectation"
            type="number"
            value={formData.stipendExpectation}
            onChange={(e) => handleInputChange('stipendExpectation', e.target.value)}
            placeholder="Monthly stipend"
          />
        </div>
      </div>

      {/* Status */}
      <div>
        <Label htmlFor="status">Status</Label>
        <Select value={formData.status} onValueChange={(value) => handleInputChange('status', value)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="invited">Invited</SelectItem>
            <SelectItem value="applied">Applied</SelectItem>
            <SelectItem value="under_review">Under Review</SelectItem>
            <SelectItem value="review_required">Review Required</SelectItem>
            <SelectItem value="accepted">Accepted</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button 
          type="submit" 
          disabled={createStudentMutation.isPending}
          className="bg-blue-600 hover:bg-blue-700"
        >
          {createStudentMutation.isPending ? 'Adding...' : 'Add Student'}
        </Button>
      </div>
    </form>
  );
}