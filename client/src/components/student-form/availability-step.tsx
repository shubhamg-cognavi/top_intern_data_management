import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { StudentFormData } from "@/pages/student-form";

interface AvailabilityStepProps {
  formData: StudentFormData;
  updateFormData: (updates: Partial<StudentFormData>) => void;
}

const roleTypes = [
  { id: "software_development", label: "Software Development" },
  { id: "data_science", label: "Data Science" },
  { id: "ui_ux_design", label: "UI/UX Design" },
  { id: "marketing", label: "Digital Marketing" },
  { id: "business_analysis", label: "Business Analysis" },
  { id: "content_creation", label: "Content Creation" }
];

export default function AvailabilityStep({ formData, updateFormData }: AvailabilityStepProps) {
  const handleRoleChange = (roleId: string, checked: boolean) => {
    const currentRoles = formData.preferredRoles;
    if (checked) {
      updateFormData({
        preferredRoles: [...currentRoles, roleId]
      });
    } else {
      updateFormData({
        preferredRoles: currentRoles.filter(role => role !== roleId)
      });
    }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold text-foreground mb-6">Availability & Preferences</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Start Date */}
        <div>
          <Label className="text-foreground text-sm font-medium mb-4 block">When can you start?</Label>
          <RadioGroup 
            value={formData.startDate} 
            onValueChange={(value) => updateFormData({ startDate: value })}
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="immediate" id="immediate" data-testid="radio-start-immediate" />
              <Label htmlFor="immediate" className="text-foreground">Immediately</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="within_month" id="within_month" data-testid="radio-start-month" />
              <Label htmlFor="within_month" className="text-foreground">Within a month</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="specific" id="specific" data-testid="radio-start-specific" />
              <Label htmlFor="specific" className="text-foreground">Specific date</Label>
            </div>
          </RadioGroup>
          {formData.startDate === 'specific' && (
            <Input
              type="date"
              className="mt-4 ml-6"
              value={formData.specificStartDate}
              onChange={(e) => updateFormData({ specificStartDate: e.target.value })}
              data-testid="input-specific-date"
            />
          )}
        </div>

        {/* Duration */}
        <div>
          <Label className="text-foreground text-sm font-medium mb-4 block">Preferred duration</Label>
          <RadioGroup 
            value={formData.duration} 
            onValueChange={(value) => updateFormData({ duration: value })}
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="1_month" id="1_month" data-testid="radio-duration-1month" />
              <Label htmlFor="1_month" className="text-foreground">1 month</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="up_to_6_months" id="up_to_6_months" data-testid="radio-duration-6months" />
              <Label htmlFor="up_to_6_months" className="text-foreground">Up to 6 months</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="longer" id="longer" data-testid="radio-duration-longer" />
              <Label htmlFor="longer" className="text-foreground">Longer than 6 months</Label>
            </div>
          </RadioGroup>
        </div>
      </div>

      {/* Preferred Roles */}
      <div className="mt-8">
        <Label className="text-foreground text-sm font-medium mb-4 block">
          Preferred role types (select all that apply)
        </Label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {roleTypes.map((role) => (
            <div 
              key={role.id} 
              className="flex items-center space-x-3 p-3 border border-input rounded-md hover:border-primary transition-colors"
            >
              <Checkbox
                id={role.id}
                checked={formData.preferredRoles.includes(role.id)}
                onCheckedChange={(checked) => handleRoleChange(role.id, !!checked)}
                data-testid={`checkbox-role-${role.id}`}
              />
              <Label htmlFor={role.id} className="text-foreground cursor-pointer">
                {role.label}
              </Label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
