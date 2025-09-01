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
import { Plus, X, Search } from "lucide-react";
import Fuse from 'fuse.js';

interface SkillsSelectionStepProps {
  formData: StudentFormData;
  updateFormData: (updates: Partial<StudentFormData>) => void;
}

interface SkillMaster {
  id: string;
  name: string;
  category: 'hard' | 'soft';
  subcategory: string;
  relevantCourses: string[];
  relevantRoles: string[];
}

const proficiencyLevels = [
  { value: 'know_about', label: 'I only know what it is', color: 'bg-yellow-100 text-yellow-800', description: 'Basic understanding' },
  { value: 'can_use', label: 'I can use it', color: 'bg-blue-100 text-blue-800', description: 'Working knowledge' },
  { value: 'can_teach', label: 'I can teach it', color: 'bg-green-100 text-green-800', description: 'Expert level' }
] as const;

export default function SkillsSelectionStep({ formData, updateFormData }: SkillsSelectionStepProps) {
  const [selectedHardSkill, setSelectedHardSkill] = useState<string>("");
  const [selectedHardProficiency, setSelectedHardProficiency] = useState<'know_about' | 'can_use' | 'can_teach'>('know_about');
  const [selectedSoftSkill, setSelectedSoftSkill] = useState<string>("");
  const [selectedSoftProficiency, setSelectedSoftProficiency] = useState<'know_about' | 'can_use' | 'can_teach'>('know_about');
  
  // Search states
  const [hardSkillSearchTerm, setHardSkillSearchTerm] = useState<string>("");
  const [softSkillSearchTerm, setSoftSkillSearchTerm] = useState<string>("");
  const [showHardSkillSuggestions, setShowHardSkillSuggestions] = useState<boolean>(false);
  const [showSoftSkillSuggestions, setShowSoftSkillSuggestions] = useState<boolean>(false);

  // Fetch hard skills
  const { data: allHardSkills = [] } = useQuery<SkillMaster[]>({
    queryKey: ['/api/skills', '?category=hard']
  });

  // Fetch soft skills
  const { data: allSoftSkills = [] } = useQuery<SkillMaster[]>({
    queryKey: ['/api/skills', '?category=soft']
  });

  // Setup fuzzy search for hard skills
  const hardSkillsFuse = useMemo(() => {
    return new Fuse(allHardSkills, {
      keys: ['name', 'subcategory'],
      threshold: 0.3,
    });
  }, [allHardSkills]);

  // Setup fuzzy search for soft skills
  const softSkillsFuse = useMemo(() => {
    return new Fuse(allSoftSkills, {
      keys: ['name', 'subcategory'],
      threshold: 0.3,
    });
  }, [allSoftSkills]);

  // Get filtered hard skills based on search
  const filteredHardSkills = useMemo(() => {
    if (!hardSkillSearchTerm.trim()) {
      return allHardSkills;
    }
    return hardSkillsFuse.search(hardSkillSearchTerm).map(result => result.item);
  }, [hardSkillSearchTerm, allHardSkills, hardSkillsFuse]);

  // Get filtered soft skills based on search
  const filteredSoftSkills = useMemo(() => {
    if (!softSkillSearchTerm.trim()) {
      return allSoftSkills;
    }
    return softSkillsFuse.search(softSkillSearchTerm).map(result => result.item);
  }, [softSkillSearchTerm, allSoftSkills, softSkillsFuse]);

  const addHardSkill = (skillName?: string) => {
    const skill = skillName || hardSkillSearchTerm;
    if (!skill || formData.technicalSkills.length >= 15) return;
    
    // Check if skill already exists
    const exists = formData.technicalSkills.some((existingSkill: any) => existingSkill.skillName === skill);
    if (exists) return;

    // Convert proficiency levels
    const proficiencyMap = {
      'know_about': 'beginner' as const,
      'can_use': 'intermediate' as const,
      'can_teach': 'advanced' as const
    };

    const newSkill: SkillWithProficiency = {
      skillName: skill,
      proficiencyLevel: proficiencyMap[selectedHardProficiency]
    };

    updateFormData({
      technicalSkills: [...formData.technicalSkills, newSkill]
    });

    // Reset
    setHardSkillSearchTerm("");
    setShowHardSkillSuggestions(false);
    setSelectedHardProficiency('know_about');
  };

  const addSoftSkill = (skillName?: string) => {
    const skill = skillName || softSkillSearchTerm;
    if (!skill || formData.softSkills.length >= 15) return;
    
    // Check if skill already exists
    const exists = formData.softSkills.some((existingSkill: any) => existingSkill.skillName === skill);
    if (exists) return;

    // Convert proficiency levels
    const proficiencyMap = {
      'know_about': 'beginner' as const,
      'can_use': 'intermediate' as const,
      'can_teach': 'advanced' as const
    };

    const newSkill: SkillWithProficiency = {
      skillName: skill,
      proficiencyLevel: proficiencyMap[selectedSoftProficiency]
    };

    updateFormData({
      softSkills: [...formData.softSkills, newSkill]
    });

    // Reset
    setSoftSkillSearchTerm("");
    setShowSoftSkillSuggestions(false);
    setSelectedSoftProficiency('know_about');
  };

  const removeHardSkill = (index: number) => {
    const updatedSkills = formData.technicalSkills.filter((_: any, i: number) => i !== index);
    updateFormData({ technicalSkills: updatedSkills });
  };

  const removeSoftSkill = (index: number) => {
    const updatedSkills = formData.softSkills.filter((_: any, i: number) => i !== index);
    updateFormData({ softSkills: updatedSkills });
  };

  const updateHardSkillProficiency = (index: number, newProficiency: 'beginner' | 'intermediate' | 'advanced') => {
    const updatedSkills = [...formData.technicalSkills];
    updatedSkills[index] = { ...updatedSkills[index], proficiencyLevel: newProficiency };
    updateFormData({ technicalSkills: updatedSkills });
  };

  const updateSoftSkillProficiency = (index: number, newProficiency: 'beginner' | 'intermediate' | 'advanced') => {
    const updatedSkills = [...formData.softSkills];
    updatedSkills[index] = { ...updatedSkills[index], proficiencyLevel: newProficiency };
    updateFormData({ softSkills: updatedSkills });
  };

  return (
    <div>
      <h2 className="text-xl font-semibold text-foreground mb-6">Technical & Soft Skills</h2>
      
      {/* Technical Skills Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-foreground">Hard/Technical Skills</h3>
          <Badge variant="secondary" className="counter-bounce" data-testid="badge-hard-count">
            {formData.technicalSkills.length}/15 selected
          </Badge>
        </div>

        <Card className="mb-4">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Type to search technical skills..."
                  value={hardSkillSearchTerm}
                  onChange={(e) => {
                    setHardSkillSearchTerm(e.target.value);
                    setShowHardSkillSuggestions(true);
                  }}
                  onFocus={() => setShowHardSkillSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowHardSkillSuggestions(false), 200)}
                  className="pl-10"
                  data-testid="input-hard-skill-search"
                />
                {showHardSkillSuggestions && hardSkillSearchTerm && filteredHardSkills.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {filteredHardSkills.slice(0, 10).map((skill) => (
                      <button
                        key={skill.id}
                        type="button"
                        className="w-full px-3 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 border-b border-gray-100"
                        onClick={() => {
                          setHardSkillSearchTerm(skill.name);
                          setShowHardSkillSuggestions(false);
                        }}
                      >
                        <div className="font-medium">{skill.name}</div>
                        {skill.subcategory && (
                          <div className="text-xs text-gray-500">{skill.subcategory}</div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <Select value={selectedHardProficiency} onValueChange={(value: 'know_about' | 'can_use' | 'can_teach') => setSelectedHardProficiency(value)}>
                <SelectTrigger data-testid="select-hard-proficiency">
                  <SelectValue placeholder="Proficiency Level" />
                </SelectTrigger>
                <SelectContent>
                  {proficiencyLevels.map((level) => (
                    <SelectItem key={level.value} value={level.value}>
                      <div>
                        <div>{level.label}</div>
                        <div className="text-xs text-muted-foreground">{level.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button 
                onClick={() => addHardSkill()}
                disabled={!hardSkillSearchTerm.trim() || formData.technicalSkills.length >= 15}
                data-testid="button-add-hard-skill"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Skill
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Display Selected Hard Skills */}
        {formData.technicalSkills.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Selected Technical Skills</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex flex-wrap gap-2">
                {formData.technicalSkills.map((skill: any, index: number) => (
                  <div 
                    key={index}
                    className="flex items-center gap-2 p-2 bg-blue-50 border border-blue-200 rounded-md"
                  >
                    <span className="font-medium text-sm">{skill.skillName}</span>
                    <Select 
                      value={skill.proficiencyLevel} 
                      onValueChange={(value: 'beginner' | 'intermediate' | 'advanced') => updateHardSkillProficiency(index, value)}
                    >
                      <SelectTrigger className="w-[120px] h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="beginner">Beginner</SelectItem>
                        <SelectItem value="intermediate">Intermediate</SelectItem>
                        <SelectItem value="advanced">Advanced</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeHardSkill(index)}
                      className="h-8 w-8 p-0 hover:bg-red-100"
                    >
                      <X className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Soft Skills Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-foreground">Soft Skills</h3>
          <Badge 
            variant={formData.softSkills.length >= 2 ? "default" : "destructive"}
            className="counter-bounce"
            data-testid="badge-soft-count"
          >
            {formData.softSkills.length}/15 selected {formData.softSkills.length < 2 && "(minimum 2 required)"}
          </Badge>
        </div>

        <Card className="mb-4">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Type to search soft skills..."
                  value={softSkillSearchTerm}
                  onChange={(e) => {
                    setSoftSkillSearchTerm(e.target.value);
                    setShowSoftSkillSuggestions(true);
                  }}
                  onFocus={() => setShowSoftSkillSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSoftSkillSuggestions(false), 200)}
                  className="pl-10"
                  data-testid="input-soft-skill-search"
                />
                {showSoftSkillSuggestions && softSkillSearchTerm && filteredSoftSkills.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {filteredSoftSkills.slice(0, 10).map((skill) => (
                      <button
                        key={skill.id}
                        type="button"
                        className="w-full px-3 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 border-b border-gray-100"
                        onClick={() => {
                          setSoftSkillSearchTerm(skill.name);
                          setShowSoftSkillSuggestions(false);
                        }}
                      >
                        <div className="font-medium">{skill.name}</div>
                        {skill.subcategory && (
                          <div className="text-xs text-gray-500">{skill.subcategory}</div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <Select value={selectedSoftProficiency} onValueChange={(value: 'know_about' | 'can_use' | 'can_teach') => setSelectedSoftProficiency(value)}>
                <SelectTrigger data-testid="select-soft-proficiency">
                  <SelectValue placeholder="Proficiency Level" />
                </SelectTrigger>
                <SelectContent>
                  {proficiencyLevels.map((level) => (
                    <SelectItem key={level.value} value={level.value}>
                      <div>
                        <div>{level.label}</div>
                        <div className="text-xs text-muted-foreground">{level.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button 
                onClick={() => addSoftSkill()}
                disabled={!softSkillSearchTerm.trim() || formData.softSkills.length >= 15}
                data-testid="button-add-soft-skill"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Skill
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Display Selected Soft Skills */}
        {formData.softSkills.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Selected Soft Skills</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex flex-wrap gap-2">
                {formData.softSkills.map((skill: any, index: number) => (
                  <div 
                    key={index}
                    className="flex items-center gap-2 p-2 bg-purple-50 border border-purple-200 rounded-md"
                  >
                    <span className="font-medium text-sm">{skill.skillName}</span>
                    <Select 
                      value={skill.proficiencyLevel} 
                      onValueChange={(value: 'beginner' | 'intermediate' | 'advanced') => updateSoftSkillProficiency(index, value)}
                    >
                      <SelectTrigger className="w-[120px] h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="beginner">Beginner</SelectItem>
                        <SelectItem value="intermediate">Intermediate</SelectItem>
                        <SelectItem value="advanced">Advanced</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSoftSkill(index)}
                      className="h-8 w-8 p-0 hover:bg-red-100"
                    >
                      <X className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Validation Messages */}
      {formData.softSkills.length === 0 && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <p className="text-sm text-amber-800">
            <strong>Note:</strong> Please select at least 2 soft skills to proceed.
          </p>
        </div>
      )}

      {formData.softSkills.length === 1 && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Almost there!</strong> Please select at least 1 more soft skill to meet the minimum requirement.
          </p>
        </div>
      )}
    </div>
  );
}