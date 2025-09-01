import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StudentFormData } from "@/pages/student-form";
import { CalendarDays, MapPin, Clock, DollarSign, Briefcase, Users, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { type AvailableRole } from "@shared/schema";

interface AvailabilityStepProps {
  formData: StudentFormData;
  updateFormData: (updates: Partial<StudentFormData>) => void;
}

// Fallback roles in case API fails to load
const fallbackInternshipRoles = [
  { value: "software_development", label: "Software Development", icon: "💻" },
  { value: "data_science", label: "Data Science & Analytics", icon: "📊" },
  { value: "ui_ux_design", label: "UI/UX Design", icon: "🎨" },
  { value: "digital_marketing", label: "Digital Marketing", icon: "📱" },
  { value: "business_analyst", label: "Business Analysis", icon: "📈" },
  { value: "content_writing", label: "Content Writing", icon: "✍️" },
  { value: "product_management", label: "Product Management", icon: "🚀" },
  { value: "quality_assurance", label: "Quality Assurance", icon: "🔍" },
  { value: "research", label: "Research & Development", icon: "🔬" },
  { value: "consulting", label: "Business Consulting", icon: "🤝" },
  { value: "sales", label: "Sales & Business Development", icon: "💼" },
  { value: "hr", label: "Human Resources", icon: "👥" }
];

const workModes = [
  { value: "remote", label: "Remote", description: "Work from anywhere", icon: "🏠" },
  { value: "on_site", label: "On-site", description: "Work from office", icon: "🏢" },
  { value: "hybrid", label: "Hybrid", description: "Mix of remote and office", icon: "🔄" }
];

const durations = [
  { value: "1_month", label: "1 Month", description: "Short-term project" },
  { value: "2_3_months", label: "2-3 Months", description: "Standard internship" },
  { value: "4_6_months", label: "4-6 Months", description: "Extended internship" },
  { value: "6_plus_months", label: "6+ Months", description: "Long-term commitment" }
];

const stipendRanges = [
  { value: "unpaid", label: "Unpaid", description: "Learning experience focused" },
  { value: "5000_10000", label: "₹5,000 - ₹10,000/month", description: "Stipend for expenses" },
  { value: "10000_20000", label: "₹10,000 - ₹20,000/month", description: "Moderate stipend" },
  { value: "20000_35000", label: "₹20,000 - ₹35,000/month", description: "Good stipend" },
  { value: "35000_plus", label: "₹35,000+/month", description: "High stipend" }
];

const workLocations = [
  { value: "goa", label: "Goa", popular: true },
  { value: "mumbai", label: "Mumbai", popular: true },
  { value: "bangalore", label: "Bangalore", popular: true },
  { value: "delhi", label: "Delhi/NCR", popular: true },
  { value: "pune", label: "Pune", popular: true },
  { value: "chennai", label: "Chennai", popular: false },
  { value: "hyderabad", label: "Hyderabad", popular: false },
  { value: "kolkata", label: "Kolkata", popular: false },
  { value: "ahmedabad", label: "Ahmedabad", popular: false },
  { value: "anywhere", label: "Open to any location", popular: false }
];

export default function AvailabilityStep({ formData, updateFormData }: AvailabilityStepProps) {
  // Fetch available roles from API
  const { data: availableRoles = [], isLoading: isLoadingRoles } = useQuery<AvailableRole[]>({
    queryKey: ['/api/available-roles'],
    queryFn: async () => {
      const response = await fetch('/api/available-roles');
      if (!response.ok) {
        throw new Error('Failed to fetch available roles');
      }
      return response.json();
    },
    retry: 1,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Transform API data to match expected format, with fallback
  const internshipRoles = isLoadingRoles ? fallbackInternshipRoles : (
    availableRoles.length > 0 ? availableRoles.map(role => ({
      value: role.name.toLowerCase().replace(/[^a-z0-9]+/g, '_'), // Convert name to URL-friendly format
      label: role.name,
      icon: role.icon || "💼"
    })) : fallbackInternshipRoles
  );
  const handleRoleChange = (roleValue: string, checked: boolean) => {
    const currentRoles = formData.internshipRoles;
    if (checked) {
      // Prevent adding more than 3 roles
      if (currentRoles.length >= 3) return;
      updateFormData({
        internshipRoles: [...currentRoles, roleValue]
      });
    } else {
      updateFormData({
        internshipRoles: currentRoles.filter(role => role !== roleValue)
      });
    }
  };

  const handleLocationChange = (locationValue: string, checked: boolean) => {
    const currentLocations = formData.workLocation || [];
    if (checked) {
      // Prevent adding more than 5 locations
      if (currentLocations.length >= 5) return;
      updateFormData({
        workLocation: [...currentLocations, locationValue]
      });
    } else {
      updateFormData({
        workLocation: currentLocations.filter(loc => loc !== locationValue)
      });
    }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold text-foreground mb-6">Internship Preferences</h2>
      
      <div className="space-y-8">
        {/* Preferred Roles - Multi-select */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Briefcase className="h-5 w-5 text-primary" />
              <h3 className="text-lg font-medium text-foreground">Preferred Internship Roles</h3>
            </div>
            <Badge 
              variant={formData.internshipRoles.length >= 1 && formData.internshipRoles.length <= 3 ? "default" : "destructive"}
              data-testid="badge-roles-count"
            >
              {formData.internshipRoles.length}/3 selected {formData.internshipRoles.length === 0 && "(select 1-3)"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            Select 1-3 roles that interest you most. This helps match you with relevant opportunities.
          </p>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {internshipRoles.map((role) => (
              <div 
                key={role.value} 
                className="flex items-center space-x-3 p-3 border border-input rounded-lg hover:border-primary transition-colors cursor-pointer"
                onClick={() => {
                  if (!(!formData.internshipRoles.includes(role.value) && formData.internshipRoles.length >= 3)) {
                    handleRoleChange(role.value, !formData.internshipRoles.includes(role.value));
                  }
                }}
                data-testid={`container-role-${role.value}`}
              >
                <Checkbox
                  id={role.value}
                  checked={formData.internshipRoles.includes(role.value)}
                  onCheckedChange={(checked) => handleRoleChange(role.value, !!checked)}
                  disabled={!formData.internshipRoles.includes(role.value) && formData.internshipRoles.length >= 3}
                  data-testid={`checkbox-role-${role.value}`}
                />
                <div className="flex-1 pointer-events-none">
                  <Label 
                    htmlFor={role.value} 
                    className={`cursor-pointer flex items-center space-x-2 ${
                      !formData.internshipRoles.includes(role.value) && formData.internshipRoles.length >= 3 
                        ? 'text-muted-foreground' 
                        : 'text-foreground'
                    }`}
                  >
                    <span>{role.icon}</span>
                    <span className="text-sm">{role.label}</span>
                  </Label>
                </div>
              </div>
            ))}
          </div>
          
          {formData.internshipRoles.length === 3 && (
            <p className="text-xs text-muted-foreground mt-3">
              💡 You've selected the maximum of 3 roles. Uncheck a role to select a different one.
            </p>
          )}
          
          {formData.internshipRoles.length > 0 && (
            <div className="mt-4 p-3 bg-muted/30 rounded-lg">
              <p className="text-sm font-medium text-foreground mb-2">Selected Roles:</p>
              <div className="flex flex-wrap gap-2">
                {formData.internshipRoles.map((roleValue) => {
                  const role = internshipRoles.find(r => r.value === roleValue);
                  return role ? (
                    <Badge key={roleValue} variant="secondary" className="text-xs">
                      {role.icon} {role.label}
                    </Badge>
                  ) : null;
                })}
              </div>
            </div>
          )}
        </Card>

        {/* Work Mode */}
        <Card className="p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Users className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-medium text-foreground">Work Mode Preference</h3>
          </div>
          <p className="text-sm text-muted-foreground mb-4">How would you prefer to work during your internship?</p>
          
          <RadioGroup 
            value={formData.internshipMode} 
            onValueChange={(value) => updateFormData({ internshipMode: value })}
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
          >
            {workModes.map((mode) => (
              <div 
                key={mode.value} 
                className="flex items-center space-x-3 p-4 border border-input rounded-lg hover:border-primary transition-colors cursor-pointer"
                onClick={() => updateFormData({ internshipMode: mode.value })}
                data-testid={`container-mode-${mode.value}`}
              >
                <RadioGroupItem value={mode.value} id={mode.value} data-testid={`radio-mode-${mode.value}`} />
                <div className="flex-1 pointer-events-none">
                  <div className="flex items-center space-x-2">
                    <span>{mode.icon}</span>
                    <Label htmlFor={mode.value} className="font-medium">{mode.label}</Label>
                  </div>
                  <p className="text-xs text-muted-foreground">{mode.description}</p>
                </div>
              </div>
            ))}
          </RadioGroup>
        </Card>

        {/* Duration & Availability */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Duration */}
          <Card className="p-6">
            <div className="flex items-center space-x-2 mb-4">
              <Clock className="h-5 w-5 text-primary" />
              <h3 className="text-lg font-medium text-foreground">Duration</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">How long can you commit to the internship?</p>
            
            <RadioGroup 
              value={formData.internshipDuration} 
              onValueChange={(value) => updateFormData({ internshipDuration: value })}
              className="space-y-3"
            >
              {durations.map((duration) => (
                <div 
                  key={duration.value} 
                  className="flex items-center space-x-3 p-3 border border-input rounded-md hover:border-primary transition-colors cursor-pointer"
                  onClick={() => updateFormData({ internshipDuration: duration.value })}
                  data-testid={`container-duration-${duration.value}`}
                >
                  <RadioGroupItem value={duration.value} id={duration.value} data-testid={`radio-duration-${duration.value}`} />
                  <div className="pointer-events-none">
                    <Label htmlFor={duration.value} className="font-medium">{duration.label}</Label>
                    <p className="text-xs text-muted-foreground">{duration.description}</p>
                  </div>
                </div>
              ))}
            </RadioGroup>
          </Card>

          {/* Start Date */}
          <Card className="p-6">
            <div className="flex items-center space-x-2 mb-4">
              <CalendarDays className="h-5 w-5 text-primary" />
              <h3 className="text-lg font-medium text-foreground">Start Date</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">When can you start your internship?</p>
            
            <RadioGroup 
              value={formData.startDate} 
              onValueChange={(value) => updateFormData({ startDate: value })}
              className="space-y-3"
            >
              <div 
                className="flex items-center space-x-3 p-3 border border-input rounded-md hover:border-primary transition-colors cursor-pointer"
                onClick={() => updateFormData({ startDate: 'immediate' })}
                data-testid="container-start-immediate"
              >
                <RadioGroupItem value="immediate" id="immediate" data-testid="radio-start-immediate" />
                <Label htmlFor="immediate" className="font-medium pointer-events-none">Immediately</Label>
              </div>
              <div 
                className="flex items-center space-x-3 p-3 border border-input rounded-md hover:border-primary transition-colors cursor-pointer"
                onClick={() => updateFormData({ startDate: 'within_month' })}
                data-testid="container-start-month"
              >
                <RadioGroupItem value="within_month" id="within_month" data-testid="radio-start-month" />
                <Label htmlFor="within_month" className="font-medium pointer-events-none">Within a month</Label>
              </div>
              <div 
                className="flex items-center space-x-3 p-3 border border-input rounded-md hover:border-primary transition-colors cursor-pointer"
                onClick={() => updateFormData({ startDate: 'specific' })}
                data-testid="container-start-specific"
              >
                <RadioGroupItem value="specific" id="specific" data-testid="radio-start-specific" />
                <Label htmlFor="specific" className="font-medium pointer-events-none">Specific date</Label>
              </div>
            </RadioGroup>
            
            {formData.startDate === 'specific' && (
              <Input
                type="date"
                className="mt-4"
                value={formData.specificStartDate}
                onChange={(e) => updateFormData({ specificStartDate: e.target.value })}
                data-testid="input-specific-date"
              />
            )}
          </Card>
        </div>

        {/* Stipend Expectations */}
        <Card className="p-6">
          <div className="flex items-center space-x-2 mb-4">
            <DollarSign className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-medium text-foreground">Stipend Expectations</h3>
          </div>
          <p className="text-sm text-muted-foreground mb-4">What are your stipend expectations for the internship?</p>
          
          {/* Guidance Message */}
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-xs text-blue-700">
              💡 <strong>Smart Tip:</strong> Consider the ₹5,000-₹10,000 or ₹10,000-₹20,000 ranges for your first internship. Many valuable learning opportunities offer moderate compensation but exceptional mentorship and skill development.
            </p>
          </div>

          <RadioGroup 
            value={formData.stipendRange} 
            onValueChange={(value) => updateFormData({ stipendRange: value })}
            className="space-y-3"
          >
            {stipendRanges.map((range, index) => {
              // Mark recommended ranges (index 1 and 2 are the 5k-10k and 10k-20k ranges)
              const isRecommended = index === 1 || index === 2;
              return (
                <div 
                  key={range.value} 
                  className={`flex items-center space-x-3 p-4 border rounded-lg hover:border-primary transition-colors cursor-pointer ${
                    isRecommended ? 'border-green-300 bg-green-50' : 'border-input'
                  }`}
                  onClick={() => updateFormData({ stipendRange: range.value })}
                  data-testid={`container-stipend-${range.value}`}
                >
                  <RadioGroupItem value={range.value} id={`stipend-${range.value}`} data-testid={`radio-stipend-${range.value}`} />
                  <div className="flex-1 pointer-events-none">
                    <div className="flex items-center space-x-2">
                      <Label htmlFor={`stipend-${range.value}`} className="font-medium">{range.label}</Label>
                      {isRecommended && (
                        <Badge variant="secondary" className="text-xs bg-green-100 text-green-700">
                          Recommended
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{range.description}</p>
                  </div>
                </div>
              );
            })}
          </RadioGroup>
        </Card>

        {/* Work Location Preference */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <MapPin className="h-5 w-5 text-primary" />
              <h3 className="text-lg font-medium text-foreground">Preferred Work Location</h3>
            </div>
            <Badge 
              variant={formData.workLocation.length >= 1 && formData.workLocation.length <= 5 ? "default" : "destructive"}
              data-testid="badge-locations-count"
            >
              {formData.workLocation.length}/5 selected
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mb-4">Select multiple cities where you'd be comfortable working (Only for on-site/hybrid roles)</p>
          
          {/* Popular Locations */}
          <div className="mb-6">
            <div className="text-sm font-medium text-foreground mb-3">Popular Metro Cities</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {workLocations.filter(loc => loc.popular).map((location) => (
                <div 
                  key={location.value} 
                  className="flex items-center space-x-3 p-3 border border-input rounded-lg hover:border-primary transition-colors cursor-pointer"
                  onClick={() => {
                    if (!(!formData.workLocation.includes(location.value) && formData.workLocation.length >= 5)) {
                      handleLocationChange(location.value, !formData.workLocation.includes(location.value));
                    }
                  }}
                  data-testid={`container-location-${location.value}`}
                >
                  <Checkbox
                    id={`location-${location.value}`}
                    checked={formData.workLocation.includes(location.value)}
                    onCheckedChange={(checked) => handleLocationChange(location.value, !!checked)}
                    disabled={!formData.workLocation.includes(location.value) && formData.workLocation.length >= 5}
                    data-testid={`checkbox-location-${location.value}`}
                  />
                  <Label 
                    htmlFor={`location-${location.value}`} 
                    className={`cursor-pointer text-sm pointer-events-none ${
                      !formData.workLocation.includes(location.value) && formData.workLocation.length >= 5
                        ? 'text-muted-foreground' 
                        : 'text-foreground'
                    }`}
                  >
                    {location.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          {/* Other Locations */}
          <div className="mb-4">
            <div className="text-sm font-medium text-foreground mb-3">Other Cities</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {workLocations.filter(loc => !loc.popular).map((location) => (
                <div 
                  key={location.value} 
                  className="flex items-center space-x-3 p-3 border border-input rounded-lg hover:border-primary transition-colors cursor-pointer"
                  onClick={() => {
                    if (!(!formData.workLocation.includes(location.value) && formData.workLocation.length >= 5)) {
                      handleLocationChange(location.value, !formData.workLocation.includes(location.value));
                    }
                  }}
                  data-testid={`container-location-other-${location.value}`}
                >
                  <Checkbox
                    id={`location-${location.value}`}
                    checked={formData.workLocation.includes(location.value)}
                    onCheckedChange={(checked) => handleLocationChange(location.value, !!checked)}
                    disabled={!formData.workLocation.includes(location.value) && formData.workLocation.length >= 5}
                    data-testid={`checkbox-location-${location.value}`}
                  />
                  <Label 
                    htmlFor={`location-${location.value}`} 
                    className={`cursor-pointer text-sm pointer-events-none ${
                      !formData.workLocation.includes(location.value) && formData.workLocation.length >= 5
                        ? 'text-muted-foreground' 
                        : 'text-foreground'
                    }`}
                  >
                    {location.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          {formData.workLocation.length > 0 && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-xs text-blue-700">
                📍 <strong>Selected:</strong> {formData.workLocation.map(loc => {
                  const location = workLocations.find(l => l.value === loc);
                  return location?.label;
                }).filter(Boolean).join(', ')}
              </p>
            </div>
          )}
        </Card>

        {/* Preferences Summary */}
        <Card className="p-6 bg-muted/30">
          <h4 className="font-medium text-foreground mb-3">Preferences Summary</h4>
          <div className="text-sm text-muted-foreground space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="font-medium">Roles:</span> 
                <div className="mt-1">
                  {formData.internshipRoles.length > 0 ? (
                    formData.internshipRoles.map(roleValue => {
                      const role = internshipRoles.find(r => r.value === roleValue);
                      return role ? role.label : roleValue;
                    }).join(', ')
                  ) : 'Not selected'}
                </div>
              </div>
              <div>
                <span className="font-medium">Mode:</span> {formData.internshipMode ? workModes.find(m => m.value === formData.internshipMode)?.label : 'Not selected'}
              </div>
              <div>
                <span className="font-medium">Duration:</span> {formData.internshipDuration ? durations.find(d => d.value === formData.internshipDuration)?.label : 'Not selected'}
              </div>
              <div>
                <span className="font-medium">Stipend:</span> {formData.stipendRange ? stipendRanges.find(s => s.value === formData.stipendRange)?.label : 'Not selected'}
              </div>
              <div>
                <span className="font-medium">Locations:</span> 
                <div className="mt-1">
                  {formData.workLocation.length > 0 ? (
                    formData.workLocation.map(locValue => {
                      const location = workLocations.find(l => l.value === locValue);
                      return location ? location.label : locValue;
                    }).join(', ')
                  ) : 'Not selected'}
                </div>
              </div>
            </div>
            <div className="mt-3 p-3 bg-primary/10 rounded-lg">
              <p className="text-xs">
                💡 <strong>Tip:</strong> Selecting 2-3 roles increases your match opportunities while keeping them relevant. Clear preferences help us match you with the most suitable internship opportunities.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}