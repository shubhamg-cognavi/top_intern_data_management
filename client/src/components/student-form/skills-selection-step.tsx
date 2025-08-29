import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StudentFormData, SkillWithProficiency } from "@/pages/student-form";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { useState, useEffect, useMemo } from "react";
import { Plus, X, Filter, Lightbulb } from "lucide-react";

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
  
  // Free text skill inputs
  const [customTechnicalSkill, setCustomTechnicalSkill] = useState<string>("");
  const [customSoftSkill, setCustomSoftSkill] = useState<string>("");

  // Fetch all technical skills
  const { data: allTechnicalSkills = [] } = useQuery<SkillMaster[]>({
    queryKey: ['/api/skills', '?category=technical'],
  });

  // Fetch all soft skills  
  const { data: allSoftSkills = [] } = useQuery<SkillMaster[]>({
    queryKey: ['/api/skills', '?category=soft'],
  });

  // Filter skills based on student's degree and course
  const filteredTechnicalSkills = useMemo(() => {
    if (!formData.course && !formData.degree) return allTechnicalSkills;
    
    return allTechnicalSkills.filter(skill => {
      const courseMatch = skill.relevantCourses.some(course => 
        course.toLowerCase().includes(formData.course.toLowerCase()) ||
        formData.course.toLowerCase().includes(course.toLowerCase())
      );
      const degreeMatch = skill.relevantCourses.some(course => 
        course.toLowerCase().includes(formData.degree.toLowerCase()) ||
        formData.degree.toLowerCase().includes(course.toLowerCase())
      );
      return courseMatch || degreeMatch;
    });
  }, [allTechnicalSkills, formData.course, formData.degree]);

  const filteredSoftSkills = useMemo(() => {
    if (!formData.course && !formData.degree) return allSoftSkills;
    
    return allSoftSkills.filter(skill => {
      const courseMatch = skill.relevantCourses.some(course => 
        course.toLowerCase().includes(formData.course.toLowerCase()) ||
        formData.course.toLowerCase().includes(course.toLowerCase())
      );
      const degreeMatch = skill.relevantCourses.some(course => 
        course.toLowerCase().includes(formData.degree.toLowerCase()) ||
        formData.degree.toLowerCase().includes(course.toLowerCase())
      );
      return courseMatch || degreeMatch;
    });
  }, [allSoftSkills, formData.course, formData.degree]);

  const addTechnicalSkill = (skillName?: string, isCustom?: boolean) => {
    const skill = skillName || selectedTechnicalSkill;
    if (!skill || formData.technicalSkills.length >= 5) return;
    
    // Check if skill already exists
    const exists = formData.technicalSkills.some(existingSkill => existingSkill.skillName === skill);
    if (exists) return;

    const newSkill: SkillWithProficiency = {
      skillName: skill,
      proficiencyLevel: selectedTechnicalProficiency
    };

    updateFormData({
      technicalSkills: [...formData.technicalSkills, newSkill]
    });

    // Reset selection
    setSelectedTechnicalSkill("");
    setCustomTechnicalSkill("");
    setSelectedTechnicalProficiency('beginner');
  };

  const addCustomTechnicalSkill = () => {
    if (!customTechnicalSkill.trim()) return;
    addTechnicalSkill(customTechnicalSkill.trim(), true);
  };

  const addSoftSkill = (skillName?: string, isCustom?: boolean) => {
    const skill = skillName || selectedSoftSkill;
    if (!skill || formData.softSkills.length >= 3) return;
    
    // Check if skill already exists
    const exists = formData.softSkills.some(existingSkill => existingSkill.skillName === skill);
    if (exists) return;

    const newSkill: SkillWithProficiency = {
      skillName: skill,
      proficiencyLevel: selectedSoftProficiency
    };

    updateFormData({
      softSkills: [...formData.softSkills, newSkill]
    });

    // Reset selection
    setSelectedSoftSkill("");
    setCustomSoftSkill("");
    setSelectedSoftProficiency('beginner');
  };

  const addCustomSoftSkill = () => {
    if (!customSoftSkill.trim()) return;
    addSoftSkill(customSoftSkill.trim(), true);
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
      
      {/* Course-based filtering info */}
      {(formData.course || formData.degree) && (
        <Card className="mb-6 bg-blue-50/50 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2 text-blue-800">
              <Filter className="h-4 w-4" />
              <span className="font-medium text-sm">Skills filtered for {formData.degree} in {formData.course}</span>
            </div>
            <p className="text-xs text-blue-600 mt-1">
              Skills most relevant to your academic background are shown first. Don't see a skill? Add it using the custom input!
            </p>
          </CardContent>
        </Card>
      )}

      {/* Technical Skills Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-foreground">Technical Skills</h3>
          <Badge variant="secondary" data-testid="badge-technical-count">
            {formData.technicalSkills.length}/5 selected
          </Badge>
        </div>

        {/* Add Technical Skill from Predefined List */}
        <Card className="mb-4">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Choose from Recommended Skills</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Select value={selectedTechnicalSkill} onValueChange={setSelectedTechnicalSkill}>
                <SelectTrigger data-testid="select-technical-skill">
                  <SelectValue placeholder="Select a technical skill" />
                </SelectTrigger>
                <SelectContent>
                  {filteredTechnicalSkills.length > 0 ? (
                    <>
                      <div className="px-2 py-1 text-xs font-medium text-muted-foreground">Recommended for your course</div>
                      {filteredTechnicalSkills
                        .filter(skill => !formData.technicalSkills.some(selected => selected.skillName === skill.name))
                        .map((skill) => (
                          <SelectItem key={skill.id} value={skill.name}>
                            {skill.name} ({skill.subcategory})
                          </SelectItem>
                        ))}
                    </>
                  ) : null}
                  
                  {allTechnicalSkills.filter(skill => !filteredTechnicalSkills.includes(skill)).length > 0 && (
                    <>
                      <div className="px-2 py-1 text-xs font-medium text-muted-foreground">Other Technical Skills</div>
                      {allTechnicalSkills
                        .filter(skill => 
                          !filteredTechnicalSkills.includes(skill) &&
                          !formData.technicalSkills.some(selected => selected.skillName === skill.name)
                        )
                        .map((skill) => (
                          <SelectItem key={skill.id} value={skill.name}>
                            {skill.name} ({skill.subcategory})
                          </SelectItem>
                        ))}
                    </>
                  )}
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
                onClick={() => addTechnicalSkill()}
                disabled={!selectedTechnicalSkill || formData.technicalSkills.length >= 5}
                data-testid="button-add-technical-skill"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Skill
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Add Custom Technical Skill */}
        <Card className="mb-4 border-dashed">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center space-x-2">
              <Lightbulb className="h-4 w-4" />
              <span>Don't see your skill? Add it here</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input
                placeholder="Enter custom technical skill"
                value={customTechnicalSkill}
                onChange={(e) => setCustomTechnicalSkill(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addCustomTechnicalSkill()}
                data-testid="input-custom-technical-skill"
              />

              <Select value={selectedTechnicalProficiency} onValueChange={(value: 'beginner' | 'intermediate' | 'advanced') => setSelectedTechnicalProficiency(value)}>
                <SelectTrigger>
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
                onClick={addCustomTechnicalSkill}
                disabled={!customTechnicalSkill.trim() || formData.technicalSkills.length >= 5}
                variant="outline"
                data-testid="button-add-custom-technical-skill"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Custom
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Selected Technical Skills */}
        <div className="space-y-3">
          {formData.technicalSkills.map((skill, index) => (
            <div key={`${skill.skillName}-${index}`} className="flex items-center justify-between p-3 bg-card border rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="font-medium">{skill.skillName}</span>
                <Badge className={cn("text-xs", getProficiencyColor(skill.proficiencyLevel))}>
                  {skill.proficiencyLevel}
                </Badge>
                {/* Show if it's a custom skill */}
                {!allTechnicalSkills.some(s => s.name === skill.skillName) && (
                  <Badge variant="outline" className="text-xs">Custom</Badge>
                )}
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
                  <X className="h-4 w-4" />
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

        {/* Add Soft Skill from Predefined List */}
        <Card className="mb-4">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Choose from Recommended Skills</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Select value={selectedSoftSkill} onValueChange={setSelectedSoftSkill}>
                <SelectTrigger data-testid="select-soft-skill">
                  <SelectValue placeholder="Select a soft skill" />
                </SelectTrigger>
                <SelectContent>
                  {filteredSoftSkills.length > 0 ? (
                    <>
                      <div className="px-2 py-1 text-xs font-medium text-muted-foreground">Recommended for your course</div>
                      {filteredSoftSkills
                        .filter(skill => !formData.softSkills.some(selected => selected.skillName === skill.name))
                        .map((skill) => (
                          <SelectItem key={skill.id} value={skill.name}>
                            {skill.name} ({skill.subcategory})
                          </SelectItem>
                        ))}
                    </>
                  ) : null}
                  
                  {allSoftSkills.filter(skill => !filteredSoftSkills.includes(skill)).length > 0 && (
                    <>
                      <div className="px-2 py-1 text-xs font-medium text-muted-foreground">Other Soft Skills</div>
                      {allSoftSkills
                        .filter(skill => 
                          !filteredSoftSkills.includes(skill) &&
                          !formData.softSkills.some(selected => selected.skillName === skill.name)
                        )
                        .map((skill) => (
                          <SelectItem key={skill.id} value={skill.name}>
                            {skill.name} ({skill.subcategory})
                          </SelectItem>
                        ))}
                    </>
                  )}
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
                onClick={() => addSoftSkill()}
                disabled={!selectedSoftSkill || formData.softSkills.length >= 3}
                data-testid="button-add-soft-skill"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Skill
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Add Custom Soft Skill */}
        <Card className="mb-4 border-dashed">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center space-x-2">
              <Lightbulb className="h-4 w-4" />
              <span>Don't see your skill? Add it here</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input
                placeholder="Enter custom soft skill"
                value={customSoftSkill}
                onChange={(e) => setCustomSoftSkill(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addCustomSoftSkill()}
                data-testid="input-custom-soft-skill"
              />

              <Select value={selectedSoftProficiency} onValueChange={(value: 'beginner' | 'intermediate' | 'advanced') => setSelectedSoftProficiency(value)}>
                <SelectTrigger>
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
                onClick={addCustomSoftSkill}
                disabled={!customSoftSkill.trim() || formData.softSkills.length >= 3}
                variant="outline"
                data-testid="button-add-custom-soft-skill"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Custom
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Selected Soft Skills */}
        <div className="space-y-3">
          {formData.softSkills.map((skill, index) => (
            <div key={`${skill.skillName}-${index}`} className="flex items-center justify-between p-3 bg-card border rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="font-medium">{skill.skillName}</span>
                <Badge className={cn("text-xs", getProficiencyColor(skill.proficiencyLevel))}>
                  {skill.proficiencyLevel}
                </Badge>
                {/* Show if it's a custom skill */}
                {!allSoftSkills.some(s => s.name === skill.skillName) && (
                  <Badge variant="outline" className="text-xs">Custom</Badge>
                )}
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
                  <X className="h-4 w-4" />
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
      <Card className="mt-6 bg-muted/30">
        <CardContent className="p-4">
          <h4 className="font-medium text-foreground mb-2">Skills Summary</h4>
          <div className="text-sm text-muted-foreground space-y-1">
            <p>• Technical Skills: {formData.technicalSkills.length}/5 selected</p>
            <p>• Soft Skills: {formData.softSkills.length}/3 selected (minimum 2 required)</p>
            {(formData.course || formData.degree) && (
              <p>• Filtered for {formData.degree} in {formData.course}</p>
            )}
            <p className="mt-2 text-xs">
              💡 Tip: Mix structured skills with custom ones to best represent your unique abilities. Higher proficiency levels show stronger expertise.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}