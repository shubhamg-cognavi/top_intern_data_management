import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { StudentFormData, SkillWithProficiency } from "@/pages/student-form";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { useState, useEffect, useMemo } from "react";
import { Plus, X, Filter, Lightbulb, Star, Target, Brain, Search, TrendingUp, Zap, Sparkles } from "lucide-react";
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

interface SkillsWithPriority {
  highlyRelevant: SkillMaster[];
  relevant: SkillMaster[];
  other: SkillMaster[];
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
  
  // Fuzzy search states
  const [hardSkillSearchTerm, setHardSkillSearchTerm] = useState<string>("");
  const [softSkillSearchTerm, setSoftSkillSearchTerm] = useState<string>("");
  const [showHardSkillSuggestions, setShowHardSkillSuggestions] = useState<boolean>(false);
  const [showSoftSkillSuggestions, setShowSoftSkillSuggestions] = useState<boolean>(false);
  const [showRecommendedHardSkills, setShowRecommendedHardSkills] = useState<boolean>(false);
  const [showRecommendedSoftSkills, setShowRecommendedSoftSkills] = useState<boolean>(false);

  // Fetch most common hard skills
  const { data: commonHardSkills = [] } = useQuery<SkillMaster[]>({
    queryKey: ['/api/skills/common', '?category=hard']
  });

  // Fetch hard skills with enhanced stream mapping
  const { data: hardSkillsData } = useQuery<SkillsWithPriority>({
    queryKey: ['/api/skills', `?category=hard&priority=true&courseName=${formData.course}&degree=${formData.degree}`],
    enabled: !!(formData.course || formData.degree),
  });

  // Fetch most common soft skills
  const { data: commonSoftSkills = [] } = useQuery<SkillMaster[]>({
    queryKey: ['/api/skills/common', '?category=soft']
  });

  // Fetch soft skills with enhanced stream mapping
  const { data: softSkillsData } = useQuery<SkillsWithPriority>({
    queryKey: ['/api/skills', `?category=soft&priority=true&courseName=${formData.course}&degree=${formData.degree}`],
    enabled: !!(formData.course || formData.degree),
  });

  // Fallback: Fetch all hard skills if no course/degree selected
  const { data: allHardSkills = [] } = useQuery<SkillMaster[]>({
    queryKey: ['/api/skills', '?category=hard'],
    enabled: !(formData.course || formData.degree),
  });

  // Fallback: Fetch all soft skills if no course/degree selected
  const { data: allSoftSkills = [] } = useQuery<SkillMaster[]>({
    queryKey: ['/api/skills', '?category=soft'],
    enabled: !(formData.course || formData.degree),
  });

  // Organize skills by priority
  const organizedHardSkills = useMemo(() => {
    if (hardSkillsData) {
      return hardSkillsData;
    }
    return {
      highlyRelevant: [],
      relevant: [],
      other: allHardSkills
    };
  }, [hardSkillsData, allHardSkills]);

  const organizedSoftSkills = useMemo(() => {
    if (softSkillsData) {
      return softSkillsData;
    }
    return {
      highlyRelevant: [],
      relevant: [],
      other: allSoftSkills
    };
  }, [softSkillsData, allSoftSkills]);

  // Set up fuzzy search for technical skills
  const hardSkillsFuse = useMemo(() => {
    const allTechSkills = [
      ...organizedHardSkills.highlyRelevant,
      ...organizedHardSkills.relevant,
      ...organizedHardSkills.other
    ];
    return new Fuse(allTechSkills, {
      keys: ['name', 'subcategory'],
      threshold: 0.3,
      minMatchCharLength: 1,
    });
  }, [organizedHardSkills]);

  // Set up fuzzy search for soft skills
  const softSkillsFuse = useMemo(() => {
    const allSoftSkillsList = [
      ...organizedSoftSkills.highlyRelevant,
      ...organizedSoftSkills.relevant,
      ...organizedSoftSkills.other
    ];
    return new Fuse(allSoftSkillsList, {
      keys: ['name', 'subcategory'],
      threshold: 0.3,
      minMatchCharLength: 1,
    });
  }, [organizedSoftSkills]);

  // Get filtered hard skills based on search
  const filteredHardSkills = useMemo(() => {
    if (!hardSkillSearchTerm.trim()) {
      return organizedHardSkills;
    }
    
    const searchResults = hardSkillsFuse.search(hardSkillSearchTerm).map(result => result.item);
    return {
      highlyRelevant: searchResults.filter(skill => 
        organizedHardSkills.highlyRelevant.some(s => s.id === skill.id)
      ),
      relevant: searchResults.filter(skill => 
        organizedHardSkills.relevant.some(s => s.id === skill.id)
      ),
      other: searchResults.filter(skill => 
        organizedHardSkills.other.some(s => s.id === skill.id)
      )
    };
  }, [hardSkillSearchTerm, organizedHardSkills, hardSkillsFuse]);

  // Get filtered soft skills based on search
  const filteredSoftSkills = useMemo(() => {
    if (!softSkillSearchTerm.trim()) {
      return organizedSoftSkills;
    }
    
    const searchResults = softSkillsFuse.search(softSkillSearchTerm).map(result => result.item);
    return {
      highlyRelevant: searchResults.filter(skill => 
        organizedSoftSkills.highlyRelevant.some(s => s.id === skill.id)
      ),
      relevant: searchResults.filter(skill => 
        organizedSoftSkills.relevant.some(s => s.id === skill.id)
      ),
      other: searchResults.filter(skill => 
        organizedSoftSkills.other.some(s => s.id === skill.id)
      )
    };
  }, [softSkillSearchTerm, organizedSoftSkills, softSkillsFuse]);

  const addHardSkill = (skillName?: string, isCustom?: boolean) => {
    const skill = skillName || hardSkillSearchTerm || selectedHardSkill;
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

    // Reset selection and search
    setSelectedHardSkill("");
    setHardSkillSearchTerm("");
    setShowHardSkillSuggestions(false);
    setSelectedHardProficiency('know_about');
  };

  const addCustomHardSkill = () => {
    if (!hardSkillSearchTerm.trim()) return;
    addHardSkill(hardSkillSearchTerm.trim(), true);
  };

  const addSoftSkill = (skillName?: string, isCustom?: boolean) => {
    const skill = skillName || softSkillSearchTerm || selectedSoftSkill;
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

    // Reset selection and search
    setSelectedSoftSkill("");
    setSoftSkillSearchTerm("");
    setShowSoftSkillSuggestions(false);
    setSelectedSoftProficiency('know_about');
  };

  const addCustomSoftSkill = () => {
    if (!softSkillSearchTerm.trim()) return;
    addSoftSkill(softSkillSearchTerm.trim(), true);
  };

  const removeHardSkill = (skillName: string) => {
    updateFormData({
      technicalSkills: formData.technicalSkills.filter((skill: any) => skill.skillName !== skillName)
    });
  };

  const removeSoftSkill = (skillName: string) => {
    updateFormData({
      softSkills: formData.softSkills.filter(skill => skill.skillName !== skillName)
    });
  };

  const updateHardSkillProficiency = (skillName: string, proficiency: 'know_about' | 'can_use' | 'can_teach') => {
    // Convert proficiency levels
    const proficiencyMap = {
      'know_about': 'beginner' as const,
      'can_use': 'intermediate' as const,
      'can_teach': 'advanced' as const
    };
    
    updateFormData({
      technicalSkills: formData.technicalSkills.map((skill: any) => 
        skill.skillName === skillName 
          ? { ...skill, proficiencyLevel: proficiencyMap[proficiency] }
          : skill
      )
    });
  };

  const updateSoftSkillProficiency = (skillName: string, proficiency: 'know_about' | 'can_use' | 'can_teach') => {
    // Convert proficiency levels
    const proficiencyMap = {
      'know_about': 'beginner' as const,
      'can_use': 'intermediate' as const,
      'can_teach': 'advanced' as const
    };
    
    updateFormData({
      softSkills: formData.softSkills.map((skill: any) => 
        skill.skillName === skillName 
          ? { ...skill, proficiencyLevel: proficiencyMap[proficiency] }
          : skill
      )
    });
  };

  const getProficiencyColor = (level: 'know_about' | 'can_use' | 'can_teach') => {
    const proficiency = proficiencyLevels.find(p => p.value === level);
    return proficiency?.color || 'bg-gray-100 text-gray-800';
  };

  // Helper function to convert stored proficiency to display proficiency
  const getDisplayProficiency = (proficiency: string): 'know_about' | 'can_use' | 'can_teach' => {
    const reverseMap: Record<string, 'know_about' | 'can_use' | 'can_teach'> = {
      'beginner': 'know_about',
      'intermediate': 'can_use', 
      'advanced': 'can_teach'
    };
    return reverseMap[proficiency] || 'know_about';
  };

  const SkillSelect = ({ 
    skills, 
    value, 
    onValueChange, 
    placeholder, 
    testId 
  }: {
    skills: SkillsWithPriority | SkillMaster[];
    value: string;
    onValueChange: (value: string) => void;
    placeholder: string;
    testId: string;
  }) => {
    const isOrganized = 'highlyRelevant' in skills;
    const organizedSkills = isOrganized ? skills : { highlyRelevant: [], relevant: [], other: skills as SkillMaster[] };

    return (
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger data-testid={testId}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {organizedSkills.highlyRelevant.length > 0 && (
            <>
              <div className="flex items-center px-2 py-1 text-xs font-medium text-green-700 bg-green-50">
                <Star className="h-3 w-3 mr-1" />
                Highly Recommended for {formData.course}
              </div>
              {organizedSkills.highlyRelevant
                .filter(skill => 
                  !(skill.category === 'hard' 
                    ? formData.technicalSkills.some((selected: any) => selected.skillName === skill.name)
                    : formData.softSkills.some(selected => selected.skillName === skill.name)
                  )
                )
                .map((skill) => (
                  <SelectItem key={skill.id} value={skill.name}>
                    <div className="flex items-center space-x-2">
                      <Star className="h-3 w-3 text-green-600" />
                      <span>{skill.name}</span>
                      <span className="text-xs text-muted-foreground">({skill.subcategory})</span>
                    </div>
                  </SelectItem>
                ))}
              {(organizedSkills.relevant.length > 0 || organizedSkills.other.length > 0) && <Separator className="my-1" />}
            </>
          )}
          
          {organizedSkills.relevant.length > 0 && (
            <>
              <div className="flex items-center px-2 py-1 text-xs font-medium text-blue-700 bg-blue-50">
                <Target className="h-3 w-3 mr-1" />
                Relevant Skills
              </div>
              {organizedSkills.relevant
                .filter(skill => 
                  !(skill.category === 'hard' 
                    ? formData.technicalSkills.some((selected: any) => selected.skillName === skill.name)
                    : formData.softSkills.some(selected => selected.skillName === skill.name)
                  )
                )
                .map((skill) => (
                  <SelectItem key={skill.id} value={skill.name}>
                    <div className="flex items-center space-x-2">
                      <Target className="h-3 w-3 text-blue-600" />
                      <span>{skill.name}</span>
                      <span className="text-xs text-muted-foreground">({skill.subcategory})</span>
                    </div>
                  </SelectItem>
                ))}
              {organizedSkills.other.length > 0 && <Separator className="my-1" />}
            </>
          )}
          
          {organizedSkills.other.length > 0 && (
            <>
              <div className="flex items-center px-2 py-1 text-xs font-medium text-gray-600 bg-gray-50">
                <Brain className="h-3 w-3 mr-1" />
                Other Skills
              </div>
              {organizedSkills.other
                .filter(skill => 
                  !(skill.category === 'hard' 
                    ? formData.technicalSkills.some((selected: any) => selected.skillName === skill.name)
                    : formData.softSkills.some(selected => selected.skillName === skill.name)
                  )
                )
                .map((skill) => (
                  <SelectItem key={skill.id} value={skill.name}>
                    <div className="flex items-center space-x-2">
                      <span>{skill.name}</span>
                      <span className="text-xs text-muted-foreground">({skill.subcategory})</span>
                    </div>
                  </SelectItem>
                ))}
            </>
          )}
        </SelectContent>
      </Select>
    );
  };

  return (
    <div>
      <h2 className="text-xl font-semibold text-foreground mb-6">Technical & Soft Skills</h2>
      
      {/* Enhanced Academic Stream Info */}
      {(formData.course || formData.degree) && (
        <Card className="mb-6 bg-gradient-to-r from-blue-50 to-green-50 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2 text-blue-800 mb-2">
              <Filter className="h-4 w-4" />
              <span className="font-medium text-sm">Enhanced Skills Mapping for {formData.degree} in {formData.course}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="flex items-center space-x-2 text-green-700">
                <Star className="h-3 w-3" />
                <span>Highly Recommended: Perfect match for your field</span>
              </div>
              <div className="flex items-center space-x-2 text-blue-700">
                <Target className="h-3 w-3" />
                <span>Relevant: Useful for your academic stream</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-600">
                <Brain className="h-3 w-3" />
                <span>Other: General skills available to all students</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Technical Skills Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-foreground">Hard/Technical Skills</h3>
          <Badge variant="secondary" className="counter-bounce" data-testid="badge-hard-count">
            {formData.technicalSkills.length}/15 selected
          </Badge>
        </div>

        {/* Prominently Display Highly Recommended Technical Skills */}
        {organizedHardSkills.highlyRelevant.length > 0 && (
          <div className="mb-6 p-4 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/30 dark:to-emerald-900/30 rounded-lg border-2 border-green-200 dark:border-green-800">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold text-green-800 dark:text-green-200 flex items-center">
                <Star className="h-4 w-4 mr-2 text-green-600" />
                🎯 Highly Recommended for {formData.course} Students
              </h4>
              <Badge variant="outline" className="text-green-700 border-green-300 text-xs">
                Top Matches
              </Badge>
            </div>
            <p className="text-xs text-green-700 dark:text-green-300 mb-3 opacity-90">
              These skills are most relevant for your academic background and career goals. Click to add instantly!
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {organizedHardSkills.highlyRelevant
                .filter(skill => !formData.technicalSkills.some((selected: any) => selected.skillName === skill.name))
                .slice(0, 6) // Limit to top 6 to avoid overwhelming
                .map((skill, index) => (
                  <button
                    key={skill.id}
                    onClick={() => {
                      if (formData.technicalSkills.length < 15) {
                        setSelectedHardSkill(skill.name);
                        setSelectedHardProficiency('know_about');
                        addHardSkill(skill.name);
                      }
                    }}
                    disabled={formData.technicalSkills.length >= 15}
                    data-testid={`quick-add-recommended-hard-${skill.name}`}
                    className={cn(
                      "skill-button p-3 bg-white dark:bg-gray-800 border-2 border-green-300 dark:border-green-700",
                      "hover:bg-green-100 dark:hover:bg-green-900/50 hover:border-green-400 dark:hover:border-green-600",
                      "disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300",
                      "flex flex-col items-center text-center space-y-1 group relative overflow-hidden",
                      "hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]"
                    )}
                    style={{ 
                      animationDelay: `${index * 0.1}s`,
                      borderRadius: '0px'
                    }}
                  >
                    <div className="flex items-center justify-center w-full">
                      <Star className="h-4 w-4 text-green-600 mr-2" />
                      <span className="font-medium text-sm text-gray-900 dark:text-gray-100">{skill.name}</span>
                    </div>
                    <span className="text-xs text-gray-600 dark:text-gray-400 opacity-75">{skill.subcategory}</span>
                    <Sparkles className="absolute bottom-1 right-1 h-3 w-3 text-green-500 opacity-0 group-hover:opacity-70 transition-opacity duration-300" />
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent to-green-200/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  </button>
                ))}
            </div>
            {organizedHardSkills.highlyRelevant.length > 6 && (
              <div className="mt-3 text-center">
                <Badge variant="outline" className="text-green-600 border-green-300 text-xs">
                  +{organizedHardSkills.highlyRelevant.length - 6} more recommended skills available in the dropdown below
                </Badge>
              </div>
            )}
          </div>
        )}

        {/* Most Common Technical Skills Quick Select */}
        {commonHardSkills.length > 0 && (
          <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border">
            <h4 className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-3 flex items-center">
              <TrendingUp className="h-4 w-4 mr-2" />
              Most Popular Technical Skills
            </h4>
            <div className="flex flex-wrap gap-2">
              {commonHardSkills.slice(0, 10).map((skill, index) => (
                <button
                  key={skill.id}
                  onClick={() => {
                    setSelectedHardSkill(skill.name);
                    setSelectedHardProficiency('know_about');
                    setHardSkillSearchTerm(skill.name);
                  }}
                  disabled={formData.technicalSkills.some((s: any) => s.skillName === skill.name)}
                  data-testid={`quick-select-hard-skill-${skill.name}`}
                  className={cn(
                    "skill-button px-3 py-1.5 text-xs bg-blue-100 dark:bg-blue-800 text-blue-800 dark:text-blue-200",
                    "hover:bg-blue-200 dark:hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed",
                    "flex items-center gap-1.5 group relative overflow-hidden"
                  )}
                  style={{ 
                    animationDelay: `${index * 0.1}s`,
                    borderRadius: '0px'
                  }}
                >
                  <TrendingUp className="h-3 w-3 trending-icon opacity-60 group-hover:opacity-100 transition-opacity" />
                  {skill.name}
                  <Sparkles className="h-3 w-3 opacity-0 group-hover:opacity-70 transition-opacity" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Technical Skills Hierarchy & Ecosystem Visualization */}
        {organizedHardSkills.other.length > 0 && (
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/30 dark:to-indigo-900/30 rounded-lg border border-blue-200">
            <h4 className="text-sm font-semibold text-blue-800 dark:text-blue-200 mb-3 flex items-center">
              <Brain className="h-4 w-4 mr-2" />
              🛠️ Technical Skills Ecosystem & Categories
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Group skills by subcategory for hierarchy */}
              {Object.entries(
                organizedHardSkills.other.reduce((acc, skill) => {
                  const subcategory = skill.subcategory || 'General';
                  if (!acc[subcategory]) acc[subcategory] = [];
                  acc[subcategory].push(skill);
                  return acc;
                }, {} as Record<string, typeof organizedHardSkills.other>)
              )
              .sort(([a], [b]) => a.localeCompare(b)) // Sort categories alphabetically
              .map(([subcategory, skills]) => (
                <div key={subcategory} className="bg-white dark:bg-gray-800 p-3 rounded border">
                  <h5 className="text-xs font-semibold text-blue-600 dark:text-blue-300 mb-2 uppercase tracking-wide">
                    {subcategory}
                  </h5>
                  <div className="space-y-1">
                    {skills.slice(0, 3).map(skill => (
                      <div
                        key={skill.id}
                        className="text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between"
                      >
                        <span className="truncate flex-1 mr-1">{skill.name}</span>
                        <button
                          onClick={() => {
                            if (formData.technicalSkills.length < 15) {
                              setSelectedHardSkill(skill.name);
                              setSelectedHardProficiency('know_about');
                              addHardSkill(skill.name);
                            }
                          }}
                          disabled={formData.technicalSkills.length >= 15 || formData.technicalSkills.some((s: any) => s.skillName === skill.name)}
                          className="text-blue-500 hover:text-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                          data-testid={`quick-add-ecosystem-hard-${skill.name}`}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    {skills.length > 3 && (
                      <div className="text-xs text-gray-400 italic">
                        +{skills.length - 3} more...
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add Technical Skill from Recommended List */}
        <Card className="mb-4 cursor-pointer" onClick={() => setShowRecommendedHardSkills(!showRecommendedHardSkills)}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Choose from Recommended Skills (Click to expand)</CardTitle>
          </CardHeader>
          {showRecommendedHardSkills && (
            <CardContent className="pt-0">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Type to search skills..."
                  value={hardSkillSearchTerm}
                  onChange={(e) => {
                    setHardSkillSearchTerm(e.target.value);
                    setShowHardSkillSuggestions(true);
                  }}
                  onFocus={() => setShowHardSkillSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowHardSkillSuggestions(false), 200)}
                  className="pl-10 search-input"
                  data-testid="input-hard-skill-search"
                />
                {showHardSkillSuggestions && (hardSkillSearchTerm || organizedHardSkills.highlyRelevant.length > 0 || organizedHardSkills.relevant.length > 0) && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {(hardSkillSearchTerm ? filteredHardSkills.highlyRelevant : organizedHardSkills.highlyRelevant).length > 0 && (
                      <>
                        <div className="px-3 py-2 text-xs font-semibold text-green-600 bg-green-50">
                          🎯 Highly Recommended
                        </div>
                        {(hardSkillSearchTerm ? filteredHardSkills.highlyRelevant : organizedHardSkills.highlyRelevant).slice(0, 3).map((skill) => (
                          <button
                            key={skill.id}
                            type="button"
                            className="suggestion-item w-full px-3 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 border-b border-gray-100"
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
                      </>
                    )}
                    {(hardSkillSearchTerm ? filteredHardSkills.relevant : organizedHardSkills.relevant).length > 0 && (
                      <>
                        <div className="px-3 py-2 text-xs font-semibold text-blue-600 bg-blue-50">
                          💡 Relevant Skills
                        </div>
                        {(hardSkillSearchTerm ? filteredHardSkills.relevant : organizedHardSkills.relevant).slice(0, 4).map((skill) => (
                          <button
                            key={skill.id}
                            type="button"
                            className="suggestion-item w-full px-3 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 border-b border-gray-100"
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
                      </>
                    )}
                    {(hardSkillSearchTerm ? filteredHardSkills.other : organizedHardSkills.other).length > 0 && (
                      <>
                        <div className="px-3 py-2 text-xs font-semibold text-gray-600 bg-gray-50">
                          📚 Other Skills
                        </div>
                        {(hardSkillSearchTerm ? filteredHardSkills.other : organizedHardSkills.other).slice(0, 3).map((skill) => (
                          <button
                            key={skill.id}
                            type="button"
                            className="suggestion-item w-full px-3 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 border-b border-gray-100"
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
                      </>
                    )}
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
          )}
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
                placeholder="Enter custom hard skill"
                value={hardSkillSearchTerm}
                onChange={(e) => setHardSkillSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addCustomHardSkill()}
                data-testid="input-custom-hard-skill"
              />

              <Select value={selectedHardProficiency} onValueChange={(value: 'know_about' | 'can_use' | 'can_teach') => setSelectedHardProficiency(value)}>
                <SelectTrigger>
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
                onClick={addCustomHardSkill}
                disabled={!hardSkillSearchTerm.trim() || formData.technicalSkills.length >= 15}
                variant="outline"
                className="skill-button group"
                data-testid="button-add-custom-hard-skill"
              >
                <Plus className="h-4 w-4 mr-2 group-hover:rotate-90 transition-transform duration-300" />
                Add Custom
                <Zap className="ml-2 h-3 w-3 opacity-0 group-hover:opacity-70 transition-opacity" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Selected Hard Skills */}
        <div className="space-y-3">
          {formData.technicalSkills.map((skill: any, index: any) => {
            // Determine if this is a highly recommended skill
            const isHighlyRecommended = organizedHardSkills.highlyRelevant.some(s => s.name === skill.skillName);
            const isRelevant = organizedHardSkills.relevant.some(s => s.name === skill.skillName);
            const allSkills = [...organizedHardSkills.highlyRelevant, ...organizedHardSkills.relevant, ...organizedHardSkills.other];
            const isCustom = !allSkills.some(s => s.name === skill.skillName);

            return (
              <div key={`${skill.skillName}-${index}`} className="flex items-center justify-between p-3 bg-card border rounded-lg">
                <div className="flex items-center space-x-3">
                  {isHighlyRecommended && <Star className="h-4 w-4 text-green-600" />}
                  {isRelevant && !isHighlyRecommended && <Target className="h-4 w-4 text-blue-600" />}
                  <span className="font-medium">{skill.skillName}</span>
                  <Badge className={cn("text-xs", getProficiencyColor(getDisplayProficiency(skill.proficiencyLevel)))}>
                    {getDisplayProficiency(skill.proficiencyLevel)}
                  </Badge>
                  {isCustom && <Badge variant="outline" className="text-xs">Custom</Badge>}
                </div>
                <div className="flex items-center space-x-2">
                  <Select 
                    value={getDisplayProficiency(skill.proficiencyLevel)} 
                    onValueChange={(value: 'know_about' | 'can_use' | 'can_teach') => updateHardSkillProficiency(skill.skillName, value)}
                  >
                    <SelectTrigger className="w-32 proficiency-badge">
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
                    onClick={() => removeHardSkill(skill.skillName)}
                    className="skill-button group"
                    data-testid={`button-remove-hard-${skill.skillName.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <X className="h-4 w-4 group-hover:rotate-180 transition-transform duration-300" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {formData.technicalSkills.length === 0 && (
          <p className="text-muted-foreground text-sm italic">Select up to 5 hard/technical skills to showcase your expertise</p>
        )}
      </div>

      {/* Soft Skills Section */}
      <div>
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

        {/* Prominently Display Highly Recommended Soft Skills */}
        {organizedSoftSkills.highlyRelevant.length > 0 && (
          <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/30 dark:to-indigo-900/30 rounded-lg border-2 border-purple-200 dark:border-purple-800">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold text-purple-800 dark:text-purple-200 flex items-center">
                <Star className="h-4 w-4 mr-2 text-purple-600" />
                🌟 Essential Soft Skills for {formData.course} Success
              </h4>
              <Badge variant="outline" className="text-purple-700 border-purple-300 text-xs">
                Career Essentials
              </Badge>
            </div>
            <p className="text-xs text-purple-700 dark:text-purple-300 mb-3 opacity-90">
              These interpersonal skills are crucial for success in your chosen field. Add them to strengthen your profile!
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {organizedSoftSkills.highlyRelevant
                .filter(skill => !formData.softSkills.some(selected => selected.skillName === skill.name))
                .slice(0, 6) // Limit to top 6 to avoid overwhelming
                .map((skill, index) => (
                  <button
                    key={skill.id}
                    onClick={() => {
                      if (formData.softSkills.length < 15) {
                        setSelectedSoftSkill(skill.name);
                        setSelectedSoftProficiency('know_about');
                        addSoftSkill(skill.name);
                      }
                    }}
                    disabled={formData.softSkills.length >= 15}
                    data-testid={`quick-add-recommended-soft-${skill.name}`}
                    className={cn(
                      "skill-button p-3 bg-white dark:bg-gray-800 border-2 border-purple-300 dark:border-purple-700",
                      "hover:bg-purple-100 dark:hover:bg-purple-900/50 hover:border-purple-400 dark:hover:border-purple-600",
                      "disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300",
                      "flex flex-col items-center text-center space-y-1 group relative overflow-hidden",
                      "hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]"
                    )}
                    style={{ 
                      animationDelay: `${index * 0.1}s`,
                      borderRadius: '0px'
                    }}
                  >
                    <div className="flex items-center justify-center w-full">
                      <Star className="h-4 w-4 text-purple-600 mr-2" />
                      <span className="font-medium text-sm text-gray-900 dark:text-gray-100">{skill.name}</span>
                    </div>
                    <span className="text-xs text-gray-600 dark:text-gray-400 opacity-75">{skill.subcategory}</span>
                    <Sparkles className="absolute bottom-1 right-1 h-3 w-3 text-purple-500 opacity-0 group-hover:opacity-70 transition-opacity duration-300" />
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent to-purple-200/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  </button>
                ))}
            </div>
            {organizedSoftSkills.highlyRelevant.length > 6 && (
              <div className="mt-3 text-center">
                <Badge variant="outline" className="text-purple-600 border-purple-300 text-xs">
                  +{organizedSoftSkills.highlyRelevant.length - 6} more recommended skills available in the dropdown below
                </Badge>
              </div>
            )}
          </div>
        )}

        {/* Most Common Soft Skills Quick Select */}
        {commonSoftSkills.length > 0 && (
          <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border">
            <h4 className="text-sm font-medium text-green-800 dark:text-green-200 mb-3 flex items-center">
              <TrendingUp className="h-4 w-4 mr-2" />
              Most Popular Soft Skills
            </h4>
            <div className="flex flex-wrap gap-2">
              {commonSoftSkills.slice(0, 10).map((skill, index) => (
                <button
                  key={skill.id}
                  onClick={() => {
                    setSelectedSoftSkill(skill.name);
                    setSelectedSoftProficiency('know_about');
                    setSoftSkillSearchTerm(skill.name);
                  }}
                  disabled={formData.softSkills.some((s: any) => s.skillName === skill.name)}
                  data-testid={`quick-select-soft-skill-${skill.name}`}
                  className={cn(
                    "skill-button px-3 py-1.5 text-xs bg-green-100 dark:bg-green-800 text-green-800 dark:text-green-200",
                    "hover:bg-green-200 dark:hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed",
                    "flex items-center gap-1.5 group relative overflow-hidden"
                  )}
                  style={{ 
                    animationDelay: `${index * 0.1}s`,
                    borderRadius: '0px'
                  }}
                >
                  <TrendingUp className="h-3 w-3 trending-icon opacity-60 group-hover:opacity-100 transition-opacity" />
                  {skill.name}
                  <Sparkles className="h-3 w-3 opacity-0 group-hover:opacity-70 transition-opacity" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Skills Hierarchy & Ecosystem Visualization */}
        {organizedSoftSkills.other.length > 0 && (
          <div className="mb-6 p-4 bg-gradient-to-r from-slate-50 to-gray-50 dark:from-slate-900/30 dark:to-gray-900/30 rounded-lg border border-gray-200">
            <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3 flex items-center">
              <Brain className="h-4 w-4 mr-2" />
              🌟 Skills Ecosystem & Hierarchy
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {/* Group skills by subcategory for hierarchy */}
              {Object.entries(
                organizedSoftSkills.other.reduce((acc, skill) => {
                  const subcategory = skill.subcategory || 'General';
                  if (!acc[subcategory]) acc[subcategory] = [];
                  acc[subcategory].push(skill);
                  return acc;
                }, {} as Record<string, typeof organizedSoftSkills.other>)
              ).map(([subcategory, skills]) => (
                <div key={subcategory} className="bg-white dark:bg-gray-800 p-3 rounded border">
                  <h5 className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    {subcategory}
                  </h5>
                  <div className="space-y-1">
                    {skills.slice(0, 4).map(skill => (
                      <div
                        key={skill.id}
                        className="text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between"
                      >
                        <span>{skill.name}</span>
                        <button
                          onClick={() => {
                            if (formData.softSkills.length < 15) {
                              setSelectedSoftSkill(skill.name);
                              setSelectedSoftProficiency('know_about');
                              addSoftSkill(skill.name);
                            }
                          }}
                          disabled={formData.softSkills.length >= 15 || formData.softSkills.some(s => s.skillName === skill.name)}
                          className="text-blue-500 hover:text-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                          data-testid={`quick-add-ecosystem-soft-${skill.name}`}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    {skills.length > 4 && (
                      <div className="text-xs text-gray-400 italic">
                        +{skills.length - 4} more...
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add Soft Skill from Recommended List */}
        <Card className="mb-4 cursor-pointer" onClick={() => setShowRecommendedSoftSkills(!showRecommendedSoftSkills)}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Choose from Recommended Skills (Click to expand)</CardTitle>
          </CardHeader>
          {showRecommendedSoftSkills && (
            <CardContent className="pt-0">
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
                {showSoftSkillSuggestions && (softSkillSearchTerm || organizedSoftSkills.highlyRelevant.length > 0 || organizedSoftSkills.relevant.length > 0) && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {(softSkillSearchTerm ? filteredSoftSkills.highlyRelevant : organizedSoftSkills.highlyRelevant).length > 0 && (
                      <>
                        <div className="px-3 py-2 text-xs font-semibold text-green-600 bg-green-50">
                          🎯 Highly Recommended
                        </div>
                        {(softSkillSearchTerm ? filteredSoftSkills.highlyRelevant : organizedSoftSkills.highlyRelevant).slice(0, 3).map((skill) => (
                          <button
                            key={skill.id}
                            type="button"
                            className="suggestion-item w-full px-3 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 border-b border-gray-100"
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
                      </>
                    )}
                    {(softSkillSearchTerm ? filteredSoftSkills.relevant : organizedSoftSkills.relevant).length > 0 && (
                      <>
                        <div className="px-3 py-2 text-xs font-semibold text-blue-600 bg-blue-50">
                          💡 Relevant Skills
                        </div>
                        {(softSkillSearchTerm ? filteredSoftSkills.relevant : organizedSoftSkills.relevant).slice(0, 4).map((skill) => (
                          <button
                            key={skill.id}
                            type="button"
                            className="suggestion-item w-full px-3 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 border-b border-gray-100"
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
                      </>
                    )}
                    {(softSkillSearchTerm ? filteredSoftSkills.other : organizedSoftSkills.other).length > 0 && (
                      <>
                        <div className="px-3 py-2 text-xs font-semibold text-gray-600 bg-gray-50">
                          📚 Other Skills
                        </div>
                        {(softSkillSearchTerm ? filteredSoftSkills.other : organizedSoftSkills.other).slice(0, 3).map((skill) => (
                          <button
                            key={skill.id}
                            type="button"
                            className="suggestion-item w-full px-3 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 border-b border-gray-100"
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
                      </>
                    )}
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
          )}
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
                value={softSkillSearchTerm}
                onChange={(e) => setSoftSkillSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addCustomSoftSkill()}
                data-testid="input-custom-soft-skill"
              />

              <Select value={selectedSoftProficiency} onValueChange={(value: 'know_about' | 'can_use' | 'can_teach') => setSelectedSoftProficiency(value)}>
                <SelectTrigger>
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
                onClick={addCustomSoftSkill}
                disabled={!softSkillSearchTerm.trim() || formData.softSkills.length >= 15}
                variant="outline"
                className="skill-button group"
                data-testid="button-add-custom-soft-skill"
              >
                <Plus className="h-4 w-4 mr-2 group-hover:rotate-90 transition-transform duration-300" />
                Add Custom
                <Zap className="ml-2 h-3 w-3 opacity-0 group-hover:opacity-70 transition-opacity" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Selected Soft Skills */}
        <div className="space-y-3">
          {formData.softSkills.map((skill, index) => {
            const isHighlyRecommended = organizedSoftSkills.highlyRelevant.some(s => s.name === skill.skillName);
            const isRelevant = organizedSoftSkills.relevant.some(s => s.name === skill.skillName);
            const allSkills = [...organizedSoftSkills.highlyRelevant, ...organizedSoftSkills.relevant, ...organizedSoftSkills.other];
            const isCustom = !allSkills.some(s => s.name === skill.skillName);

            return (
              <div key={`${skill.skillName}-${index}`} className="flex items-center justify-between p-3 bg-card border rounded-lg">
                <div className="flex items-center space-x-3">
                  {isHighlyRecommended && <Star className="h-4 w-4 text-green-600" />}
                  {isRelevant && !isHighlyRecommended && <Target className="h-4 w-4 text-blue-600" />}
                  <span className="font-medium">{skill.skillName}</span>
                  <Badge className={cn("text-xs", getProficiencyColor(getDisplayProficiency(skill.proficiencyLevel)))}>
                    {getDisplayProficiency(skill.proficiencyLevel)}
                  </Badge>
                  {isCustom && <Badge variant="outline" className="text-xs">Custom</Badge>}
                </div>
                <div className="flex items-center space-x-2">
                  <Select 
                    value={getDisplayProficiency(skill.proficiencyLevel)} 
                    onValueChange={(value: 'know_about' | 'can_use' | 'can_teach') => updateSoftSkillProficiency(skill.skillName, value)}
                  >
                    <SelectTrigger className="w-32 proficiency-badge">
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
            );
          })}
        </div>

        {formData.softSkills.length === 0 && (
          <p className="text-muted-foreground text-sm italic">Select 2-3 soft skills that represent your interpersonal abilities</p>
        )}
      </div>

      {/* Enhanced Skills Summary */}
      <Card className="mt-6 bg-muted/30">
        <CardContent className="p-4">
          <h4 className="font-medium text-foreground mb-3">Enhanced Skills Summary</h4>
          <div className="text-sm text-muted-foreground space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p>• Hard/Technical Skills: {formData.technicalSkills.length}/15 selected</p>
                <p>• Soft Skills: {formData.softSkills.length}/15 selected (minimum 2 required)</p>
              </div>
              <div>
                {(formData.course || formData.degree) && (
                  <>
                    <p>• Mapped for: {formData.degree} in {formData.course}</p>
                    <p>• Stream-specific recommendations prioritized</p>
                  </>
                )}
              </div>
            </div>
            <div className="mt-3 p-3 bg-primary/10 rounded-lg">
              <p className="text-xs">
                <strong>💡 Enhanced Matching:</strong> Skills are now intelligently mapped to your academic background. 
                Highly recommended skills (⭐) give you the best advantage with recruiters in your field. 
                Custom skills help showcase unique abilities not in our database.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}