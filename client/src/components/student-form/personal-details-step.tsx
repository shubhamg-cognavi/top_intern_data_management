import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StudentFormData } from "@/pages/student-form";
import UniversitySelect from "@/components/university-select";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";

interface PersonalDetailsStepProps {
  formData: StudentFormData;
  updateFormData: (updates: Partial<StudentFormData>) => void;
}

interface Course {
  id: string;
  name: string;
  degree: string;
  category: string;
}

export default function PersonalDetailsStep({ formData, updateFormData }: PersonalDetailsStepProps) {
  const [selectedDegree, setSelectedDegree] = useState(formData.degree || "");
  
  // Fetch courses based on selected degree
  const { data: courses = [] } = useQuery<Course[]>({
    queryKey: ['/api/courses', ...(selectedDegree ? [`?degree=${selectedDegree}`] : [])],
    enabled: !!selectedDegree,
  });

  // Update degree in form data when it changes
  useEffect(() => {
    if (selectedDegree !== formData.degree) {
      updateFormData({ 
        degree: selectedDegree,
        course: "" // Reset course when degree changes
      });
    }
  }, [selectedDegree, formData.degree, updateFormData]);

  return (
    <div>
      <h2 className="text-xl font-semibold text-foreground mb-6">Personal Information</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <Label htmlFor="name" className="text-foreground">Full Name *</Label>
          <Input
            id="name"
            type="text"
            placeholder="Enter your full name"
            value={formData.name}
            onChange={(e) => updateFormData({ name: e.target.value })}
            className="mt-2"
            required
            data-testid="input-name"
          />
        </div>
        <div>
          <Label htmlFor="email" className="text-foreground">Email Address *</Label>
          <Input
            id="email"
            type="email"
            placeholder="your.email@university.edu"
            value={formData.email}
            onChange={(e) => updateFormData({ email: e.target.value })}
            className="mt-2"
            required
            data-testid="input-email"
          />
        </div>
        <div>
          <Label htmlFor="phone" className="text-foreground">Phone Number *</Label>
          <Input
            id="phone"
            type="tel"
            placeholder="+91 9876543210"
            value={formData.phone}
            onChange={(e) => updateFormData({ phone: e.target.value })}
            className="mt-2"
            required
            data-testid="input-phone"
          />
        </div>
        <div>
          <Label htmlFor="university" className="text-foreground">University *</Label>
          <UniversitySelect
            value={formData.university}
            onChange={(value) => updateFormData({ university: value })}
            placeholder="Search and select your university..."
            className="mt-2"
          />
        </div>
        <div className="md:col-span-2">
          <Label className="text-foreground mb-4 block">Academic Information</Label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Degree Selection */}
            <div>
              <Label className="text-foreground text-sm">Degree Level *</Label>
              <Select value={selectedDegree} onValueChange={setSelectedDegree}>
                <SelectTrigger className="mt-2" data-testid="select-degree">
                  <SelectValue placeholder="Select Degree Level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bachelor">Bachelor's Degree</SelectItem>
                  <SelectItem value="master">Post Graduation (Master's)</SelectItem>
                  <SelectItem value="phd">PhD</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Course Selection */}
            <div>
              <Label className="text-foreground text-sm">Course *</Label>
              <Select 
                value={formData.course} 
                onValueChange={(value) => updateFormData({ course: value })}
                disabled={!selectedDegree}
              >
                <SelectTrigger className="mt-2" data-testid="select-course">
                  <SelectValue placeholder={selectedDegree ? "Select Course" : "Select Degree First"} />
                </SelectTrigger>
                <SelectContent>
                  {courses.map((course) => (
                    <SelectItem key={course.id} value={course.name}>
                      {course.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Graduation Year */}
            <div>
              <Label className="text-foreground text-sm">Graduation Year *</Label>
              <Select value={formData.year} onValueChange={(value) => updateFormData({ year: value })}>
                <SelectTrigger className="mt-2" data-testid="select-year">
                  <SelectValue placeholder="Graduation Year" />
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
        </div>
      </div>
    </div>
  );
}
