import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Download, CheckCircle } from "lucide-react";
import { type Student } from "@shared/schema";

interface CSVExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
}

interface FieldOption {
  key: string;
  label: string;
  category: string;
}

const fieldOptions: FieldOption[] = [
  // Basic Information
  { key: 'name', label: 'Full Name', category: 'Basic Information' },
  { key: 'email', label: 'Email Address', category: 'Basic Information' },
  { key: 'phone', label: 'Phone Number', category: 'Basic Information' },
  
  // Academic Information
  { key: 'university', label: 'University', category: 'Academic Information' },
  { key: 'course', label: 'Course', category: 'Academic Information' },
  { key: 'year', label: 'Year of Study', category: 'Academic Information' },
  
  // Skills
  { key: 'technicalSkills', label: 'Technical Skills', category: 'Skills' },
  { key: 'softSkills', label: 'Soft Skills', category: 'Skills' },
  
  // Availability & Preferences
  { key: 'startDate', label: 'Start Date Preference', category: 'Availability & Preferences' },
  { key: 'specificStartDate', label: 'Specific Start Date', category: 'Availability & Preferences' },
  { key: 'duration', label: 'Duration Preference', category: 'Availability & Preferences' },
  { key: 'preferredRoles', label: 'Preferred Roles', category: 'Availability & Preferences' },
  
  // Portfolio & Assessments
  { key: 'videoIntro', label: 'Video Introduction URL', category: 'Portfolio & Assessments' },
  { key: 'psychometricResults', label: 'Psychometric Test URL', category: 'Portfolio & Assessments' },
  { key: 'resumeFileName', label: 'Resume File Name', category: 'Portfolio & Assessments' },
  
  // Status & Tracking
  { key: 'status', label: 'Application Status', category: 'Status & Tracking' },
  { key: 'canSendMessages', label: 'Messaging Permission', category: 'Status & Tracking' },
  { key: 'appliedAt', label: 'Application Date', category: 'Status & Tracking' },
  { key: 'createdAt', label: 'Profile Created Date', category: 'Status & Tracking' },
  { key: 'updatedAt', label: 'Last Updated Date', category: 'Status & Tracking' },
  
  // Availability Tracking
  { key: 'availabilityStartDate', label: 'Availability Start Date', category: 'Availability Tracking' },
  { key: 'availabilityEndDate', label: 'Availability End Date', category: 'Availability Tracking' },
  { key: 'availabilityExpired', label: 'Availability Expired', category: 'Availability Tracking' },
];

const categories = Array.from(new Set(fieldOptions.map(f => f.category)));

export default function CSVExportModal({ isOpen, onClose, students }: CSVExportModalProps) {
  const [selectedFields, setSelectedFields] = useState<string[]>([
    'name', 'email', 'phone', 'university', 'course', 'status', 'appliedAt'
  ]);
  const { toast } = useToast();

  const exportMutation = useMutation({
    mutationFn: async (fields: string[]) => {
      const token = localStorage.getItem('adminToken');
      const response = await apiRequest('POST', '/api/admin/students/export-csv', 
        { fields, studentIds: students.map(s => s.id) }, 
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );
      return response;
    },
    onSuccess: async (response) => {
      // Create blob and download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students-export-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Export Successful",
        description: `CSV file with ${students.length} students has been downloaded.`,
      });
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Export Failed",
        description: error.message || "Unable to export CSV. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFieldToggle = (fieldKey: string) => {
    setSelectedFields(prev => 
      prev.includes(fieldKey) 
        ? prev.filter(f => f !== fieldKey)
        : [...prev, fieldKey]
    );
  };

  const handleCategoryToggle = (category: string) => {
    const categoryFields = fieldOptions.filter(f => f.category === category).map(f => f.key);
    const allSelected = categoryFields.every(field => selectedFields.includes(field));
    
    if (allSelected) {
      // Deselect all fields in this category
      setSelectedFields(prev => prev.filter(f => !categoryFields.includes(f)));
    } else {
      // Select all fields in this category
      setSelectedFields(prev => Array.from(new Set([...prev, ...categoryFields])));
    }
  };

  const handleSelectAll = () => {
    if (selectedFields.length === fieldOptions.length) {
      setSelectedFields([]);
    } else {
      setSelectedFields(fieldOptions.map(f => f.key));
    }
  };

  const handleExport = () => {
    if (selectedFields.length === 0) {
      toast({
        title: "No Fields Selected",
        description: "Please select at least one field to export.",
        variant: "destructive",
      });
      return;
    }
    exportMutation.mutate(selectedFields);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Export Students to CSV</DialogTitle>
          <DialogDescription>
            Select which fields to include in your CSV export. 
            Exporting {students.length} student{students.length !== 1 ? 's' : ''}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Select All Control */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="select-all"
                checked={selectedFields.length === fieldOptions.length}
                onCheckedChange={handleSelectAll}
                data-testid="checkbox-select-all"
              />
              <Label htmlFor="select-all" className="font-medium">
                Select All Fields ({selectedFields.length}/{fieldOptions.length})
              </Label>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedFields(['name', 'email', 'phone', 'university', 'course', 'status', 'appliedAt'])}
              data-testid="button-reset-defaults"
            >
              Reset to Defaults
            </Button>
          </div>

          <Separator />

          {/* Field Selection by Category */}
          <ScrollArea className="h-80">
            <div className="space-y-6">
              {categories.map(category => {
                const categoryFields = fieldOptions.filter(f => f.category === category);
                const selectedCount = categoryFields.filter(f => selectedFields.includes(f.key)).length;
                
                return (
                  <div key={category} className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id={`category-${category}`}
                        checked={selectedCount === categoryFields.length}
                        onCheckedChange={() => handleCategoryToggle(category)}
                        data-testid={`checkbox-category-${category.toLowerCase().replace(/\s+/g, '-')}`}
                      />
                      <Label htmlFor={`category-${category}`} className="font-medium text-sm">
                        {category} ({selectedCount}/{categoryFields.length})
                      </Label>
                    </div>
                    
                    <div className="ml-6 grid grid-cols-2 gap-2">
                      {categoryFields.map(field => (
                        <div key={field.key} className="flex items-center space-x-2">
                          <Checkbox
                            id={field.key}
                            checked={selectedFields.includes(field.key)}
                            onCheckedChange={() => handleFieldToggle(field.key)}
                            data-testid={`checkbox-field-${field.key}`}
                          />
                          <Label htmlFor={field.key} className="text-sm">
                            {field.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={exportMutation.isPending}>
            Cancel
          </Button>
          <Button 
            onClick={handleExport} 
            disabled={exportMutation.isPending || selectedFields.length === 0}
            data-testid="button-export-csv"
          >
            {exportMutation.isPending ? (
              "Exporting..."
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Export CSV ({selectedFields.length} fields)
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}