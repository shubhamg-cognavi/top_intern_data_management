import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StudentFormData } from "@/pages/student-form";

interface PersonalDetailsStepProps {
  formData: StudentFormData;
  updateFormData: (updates: Partial<StudentFormData>) => void;
}

export default function PersonalDetailsStep({ formData, updateFormData }: PersonalDetailsStepProps) {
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
          <Input
            id="university"
            type="text"
            placeholder="Your University Name"
            value={formData.university}
            onChange={(e) => updateFormData({ university: e.target.value })}
            className="mt-2"
            required
            data-testid="input-university"
          />
        </div>
        <div className="md:col-span-2">
          <Label className="text-foreground mb-4 block">Course & Year</Label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              placeholder="B.Tech in Computer Science"
              value={formData.course}
              onChange={(e) => updateFormData({ course: e.target.value })}
              data-testid="input-course"
            />
            <Select value={formData.year} onValueChange={(value) => updateFormData({ year: value })}>
              <SelectTrigger data-testid="select-year">
                <SelectValue placeholder="Select Year" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1st Year">1st Year</SelectItem>
                <SelectItem value="2nd Year">2nd Year</SelectItem>
                <SelectItem value="3rd Year">3rd Year</SelectItem>
                <SelectItem value="4th Year">4th Year</SelectItem>
                <SelectItem value="Graduate">Graduate</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </div>
  );
}
