import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { StudentFormData, SkillWithProficiency } from "@/pages/student-form";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";

interface SkillsSelectionStepProps {
  formData: StudentFormData;
  updateFormData: (updates: Partial<StudentFormData>) => void;
}

interface SkillMaster {
  id: string;
  name: string;
  category: 'technical' | 'soft';
  subcategory: string;
  relevantCourses: string[];
  relevantRoles: string[];
}

const proficiencyLevels = [
  { value: 'beginner', label: 'Beginner', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'intermediate', label: 'Intermediate', color: 'bg-blue-100 text-blue-800' },
  { value: 'advanced', label: 'Advanced', color: 'bg-green-100 text-green-800' }
] as const;

export default function SkillsSelectionStep({ formData, updateFormData }: SkillsSelectionStepProps) {
  const [selectedTechnicalSkill, setSelectedTechnicalSkill] = useState<string>("");
  const [selectedTechnicalProficiency, setSelectedTechnicalProficiency] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [selectedSoftSkill, setSelectedSoftSkill] = useState<string>("");
  const [selectedSoftProficiency, setSelectedSoftProficiency] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');

  // Fetch all technical skills
  const { data: technicalSkills = [] } = useQuery<SkillMaster[]>({
    queryKey: ['/api/skills', '?category=technical'],
  });

  // Fetch all soft skills  
  const { data: softSkills = [] } = useQuery<SkillMaster[]>({
    queryKey: ['/api/skills', '?category=soft'],
  });

  const addTechnicalSkill = () => {
    if (!selectedTechnicalSkill || formData.technicalSkills.length >= 5) return;
    
    // Check if skill already exists
    const exists = formData.technicalSkills.some(skill => skill.skillName === selectedTechnicalSkill);
    if (exists) return;

    const newSkill: SkillWithProficiency = {
      skillName: selectedTechnicalSkill,
      proficiencyLevel: selectedTechnicalProficiency
    };

    updateFormData({
      technicalSkills: [...formData.technicalSkills, newSkill]
    });

    // Reset selection
    setSelectedTechnicalSkill("");
    setSelectedTechnicalProficiency('beginner');
  };

  const addSoftSkill = () => {
    if (!selectedSoftSkill || formData.softSkills.length >= 3) return;
    
    // Check if skill already exists
    const exists = formData.softSkills.some(skill => skill.skillName === selectedSoftSkill);
    if (exists) return;

    const newSkill: SkillWithProficiency = {
      skillName: selectedSoftSkill,
      proficiencyLevel: selectedSoftProficiency
    };

    updateFormData({
      softSkills: [...formData.softSkills, newSkill]
    });

    // Reset selection
    setSelectedSoftSkill("");
    setSelectedSoftProficiency('beginner');
  };

  const removeTechnicalSkill = (skillName: string) => {
    updateFormData({
      technicalSkills: formData.technicalSkills.filter(skill => skill.skillName !== skillName)
    });
  };

  const removeSoftSkill = (skillName: string) => {
    updateFormData({
      softSkills: formData.softSkills.filter(skill => skill.skillName !== skillName)
    });
  };

  const updateTechnicalSkillProficiency = (skillName: string, proficiency: 'beginner' | 'intermediate' | 'advanced') => {
    updateFormData({
      technicalSkills: formData.technicalSkills.map(skill => 
        skill.skillName === skillName 
          ? { ...skill, proficiencyLevel: proficiency }
          : skill
      )
    });
  };

  const updateSoftSkillProficiency = (skillName: string, proficiency: 'beginner' | 'intermediate' | 'advanced') => {
    updateFormData({
      softSkills: formData.softSkills.map(skill => 
        skill.skillName === skillName 
          ? { ...skill, proficiencyLevel: proficiency }
          : skill
      )
    });
  };

  const getProficiencyColor = (level: 'beginner' | 'intermediate' | 'advanced') => {
    const proficiency = proficiencyLevels.find(p => p.value === level);
    return proficiency?.color || 'bg-gray-100 text-gray-800';
  };

  return (
    <div>
      <h2 className="text-xl font-semibold text-foreground mb-6">Technical & Soft Skills</h2>
      
      {/* Technical Skills Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-foreground">Technical Skills</h3>
          <Badge variant="secondary" data-testid="badge-technical-count">
            {formData.technicalSkills.length}/5 selected
          </Badge>
        </div>

        {/* Add Technical Skill */}
        <div className="bg-muted/50 p-4 rounded-lg mb-4">
          <Label className="text-sm font-medium text-foreground mb-2 block">Add Technical Skill</Label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Select value={selectedTechnicalSkill} onValueChange={setSelectedTechnicalSkill}>
              <SelectTrigger data-testid="select-technical-skill">
                <SelectValue placeholder="Select a technical skill" />
              </SelectTrigger>
              <SelectContent>
                {technicalSkills
                  .filter(skill => !formData.technicalSkills.some(selected => selected.skillName === skill.name))
                  .map((skill) => (
                    <SelectItem key={skill.id} value={skill.name}>
                      {skill.name} ({skill.subcategory})
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>

            <Select value={selectedTechnicalProficiency} onValueChange={(value: 'beginner' | 'intermediate' | 'advanced') => setSelectedTechnicalProficiency(value)}>
              <SelectTrigger data-testid="select-technical-proficiency">
                <SelectValue placeholder="Proficiency Level" />
              </SelectTrigger>
              <SelectContent>
                {proficiencyLevels.map((level) => (
                  <SelectItem key={level.value} value={level.value}>
                    {level.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button 
              onClick={addTechnicalSkill}
              disabled={!selectedTechnicalSkill || formData.technicalSkills.length >= 5}
              data-testid="button-add-technical-skill"
            >
              Add Skill
            </Button>
          </div>
        </div>

        {/* Selected Technical Skills */}
        <div className="space-y-3">
          {formData.technicalSkills.map((skill, index) => (
            <div key={`${skill.skillName}-${index}`} className="flex items-center justify-between p-3 bg-card border rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="font-medium">{skill.skillName}</span>
                <Badge className={cn("text-xs", getProficiencyColor(skill.proficiencyLevel))}>
                  {skill.proficiencyLevel}
                </Badge>
              </div>
              <div className="flex items-center space-x-2">
                <Select 
                  value={skill.proficiencyLevel} 
                  onValueChange={(value: 'beginner' | 'intermediate' | 'advanced') => updateTechnicalSkillProficiency(skill.skillName, value)}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {proficiencyLevels.map((level) => (
                      <SelectItem key={level.value} value={level.value}>
                        {level.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => removeTechnicalSkill(skill.skillName)}
                  data-testid={`button-remove-technical-${skill.skillName.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>

        {formData.technicalSkills.length === 0 && (
          <p className="text-muted-foreground text-sm italic">Select up to 5 technical skills to showcase your expertise</p>
        )}
      </div>

      {/* Soft Skills Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-foreground">Soft Skills</h3>
          <Badge 
            variant={formData.softSkills.length >= 2 ? "default" : "destructive"}
            data-testid="badge-soft-count"
          >
            {formData.softSkills.length}/3 selected {formData.softSkills.length < 2 && "(minimum 2 required)"}
          </Badge>
        </div>

        {/* Add Soft Skill */}
        <div className="bg-muted/50 p-4 rounded-lg mb-4">
          <Label className="text-sm font-medium text-foreground mb-2 block">Add Soft Skill</Label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Select value={selectedSoftSkill} onValueChange={setSelectedSoftSkill}>
              <SelectTrigger data-testid="select-soft-skill">
                <SelectValue placeholder="Select a soft skill" />
              </SelectTrigger>
              <SelectContent>
                {softSkills
                  .filter(skill => !formData.softSkills.some(selected => selected.skillName === skill.name))
                  .map((skill) => (
                    <SelectItem key={skill.id} value={skill.name}>
                      {skill.name} ({skill.subcategory})
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>

            <Select value={selectedSoftProficiency} onValueChange={(value: 'beginner' | 'intermediate' | 'advanced') => setSelectedSoftProficiency(value)}>
              <SelectTrigger data-testid="select-soft-proficiency">
                <SelectValue placeholder="Proficiency Level" />
              </SelectTrigger>
              <SelectContent>
                {proficiencyLevels.map((level) => (
                  <SelectItem key={level.value} value={level.value}>
                    {level.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button 
              onClick={addSoftSkill}
              disabled={!selectedSoftSkill || formData.softSkills.length >= 3}
              data-testid="button-add-soft-skill"
            >
              Add Skill
            </Button>
          </div>
        </div>

        {/* Selected Soft Skills */}
        <div className="space-y-3">
          {formData.softSkills.map((skill, index) => (
            <div key={`${skill.skillName}-${index}`} className="flex items-center justify-between p-3 bg-card border rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="font-medium">{skill.skillName}</span>
                <Badge className={cn("text-xs", getProficiencyColor(skill.proficiencyLevel))}>
                  {skill.proficiencyLevel}
                </Badge>
              </div>
              <div className="flex items-center space-x-2">
                <Select 
                  value={skill.proficiencyLevel} 
                  onValueChange={(value: 'beginner' | 'intermediate' | 'advanced') => updateSoftSkillProficiency(skill.skillName, value)}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {proficiencyLevels.map((level) => (
                      <SelectItem key={level.value} value={level.value}>
                        {level.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => removeSoftSkill(skill.skillName)}
                  data-testid={`button-remove-soft-${skill.skillName.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>

        {formData.softSkills.length === 0 && (
          <p className="text-muted-foreground text-sm italic">Select 2-3 soft skills that represent your interpersonal abilities</p>
        )}
      </div>

      {/* Skills Summary */}
      <div className="mt-6 p-4 bg-muted/30 rounded-lg">
        <h4 className="font-medium text-foreground mb-2">Skills Summary</h4>
        <div className="text-sm text-muted-foreground space-y-1">
          <p>• Technical Skills: {formData.technicalSkills.length}/5 selected</p>
          <p>• Soft Skills: {formData.softSkills.length}/3 selected (minimum 2 required)</p>
          <p className="mt-2 text-xs">
            💡 Tip: Choose skills that match your course and career goals. Higher proficiency levels show stronger expertise.
          </p>
        </div>
      </div>
    </div>
  );
}