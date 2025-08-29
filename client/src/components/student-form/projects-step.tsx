import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { StudentFormData, SkillWithProficiency } from "@/pages/student-form";
import { useQuery } from "@tanstack/react-query";
import { Plus, Trash2, Upload, Github, ExternalLink, Users, Calendar, FolderOpen, AlertCircle } from "lucide-react";

interface ProjectsStepProps {
  formData: StudentFormData;
  updateFormData: (updates: Partial<StudentFormData>) => void;
}

interface SkillMaster {
  id: string;
  name: string;
  category: 'technical' | 'soft';
}

const projectCategories = [
  { value: "web_development", label: "Web Development", icon: "🌐" },
  { value: "mobile_app", label: "Mobile App", icon: "📱" },
  { value: "data_science", label: "Data Science", icon: "📊" },
  { value: "machine_learning", label: "Machine Learning", icon: "🤖" },
  { value: "ui_ux_design", label: "UI/UX Design", icon: "🎨" },
  { value: "game_development", label: "Game Development", icon: "🎮" },
  { value: "desktop_app", label: "Desktop Application", icon: "💻" },
  { value: "iot_hardware", label: "IoT/Hardware", icon: "🔧" },
  { value: "research", label: "Research Project", icon: "🔬" },
  { value: "business", label: "Business/Marketing", icon: "💼" },
  { value: "other", label: "Other", icon: "📁" }
];

const projectDurations = [
  { value: "less_than_week", label: "Less than a week" },
  { value: "1_2_weeks", label: "1-2 weeks" },
  { value: "1_month", label: "1 month" },
  { value: "2_3_months", label: "2-3 months" },
  { value: "6_months", label: "6 months" },
  { value: "1_year_plus", label: "1 year or more" }
];

const teamSizes = [
  { value: "individual", label: "Individual project" },
  { value: "2_3", label: "2-3 members" },
  { value: "4_6", label: "4-6 members" },
  { value: "7_plus", label: "7+ members" }
];

export default function ProjectsStep({ formData, updateFormData }: ProjectsStepProps) {
  const [draggedOver, setDraggedOver] = useState<number | null>(null);

  // Fetch all skills for selection
  const { data: allSkills = [] } = useQuery<SkillMaster[]>({
    queryKey: ['/api/skills'],
  });

  // Get combined skills from form data and available skills
  const availableSkillNames = [
    ...formData.technicalSkills.map(s => s.skillName),
    ...formData.softSkills.map(s => s.skillName),
    ...allSkills.map(s => s.name)
  ].filter((skill, index, array) => array.indexOf(skill) === index);

  const addProject = () => {
    const newProject = {
      title: '',
      description: '',
      link: '',
      githubUrl: '',
      liveUrl: '',
      skillsUsed: [],
      category: '',
      duration: '',
      teamSize: '',
      files: []
    };
    updateFormData({
      projects: [...formData.projects, newProject]
    });
  };

  const removeProject = (index: number) => {
    updateFormData({
      projects: formData.projects.filter((_, i) => i !== index)
    });
  };

  const updateProject = (index: number, field: string, value: any) => {
    const updatedProjects = formData.projects.map((project, i) => 
      i === index ? { ...project, [field]: value } : project
    );
    updateFormData({ projects: updatedProjects });
  };

  const addSkillToProject = (projectIndex: number, skill: string) => {
    const project = formData.projects[projectIndex];
    if (!project.skillsUsed.includes(skill)) {
      updateProject(projectIndex, 'skillsUsed', [...project.skillsUsed, skill]);
    }
  };

  const removeSkillFromProject = (projectIndex: number, skill: string) => {
    const project = formData.projects[projectIndex];
    updateProject(projectIndex, 'skillsUsed', project.skillsUsed.filter(s => s !== skill));
  };

  const handleFileUpload = (projectIndex: number, files: FileList | null) => {
    if (!files) return;
    
    const newFiles = Array.from(files).filter(file => {
      // Allow images, documents, and common project files
      const allowedTypes = [
        'image/jpeg', 'image/png', 'image/gif', 'image/webp',
        'application/pdf',
        'text/plain',
        'application/zip',
        'application/x-zip-compressed'
      ];
      return allowedTypes.includes(file.type) && file.size <= 10 * 1024 * 1024; // 10MB limit
    });

    const project = formData.projects[projectIndex];
    const currentFiles = project.files || [];
    updateProject(projectIndex, 'files', [...currentFiles, ...newFiles]);
  };

  const removeFile = (projectIndex: number, fileIndex: number) => {
    const project = formData.projects[projectIndex];
    const files = project.files || [];
    updateProject(projectIndex, 'files', files.filter((_, i) => i !== fileIndex));
  };

  const isValidProject = (project: any) => {
    return project.title.trim() && project.description.trim() && project.category && project.skillsUsed.length >= 1;
  };

  const validProjectsCount = formData.projects.filter(isValidProject).length;
  const isProjectRequirementMet = validProjectsCount >= 1;

  return (
    <div>
      <h2 className="text-xl font-semibold text-foreground mb-6">Projects & Portfolio</h2>
      
      {/* Project Requirements Alert */}
      <Alert className={`mb-6 ${isProjectRequirementMet ? 'border-green-200 bg-green-50' : 'border-orange-200 bg-orange-50'}`}>
        <AlertCircle className={`h-4 w-4 ${isProjectRequirementMet ? 'text-green-600' : 'text-orange-600'}`} />
        <AlertDescription className={isProjectRequirementMet ? 'text-green-800' : 'text-orange-800'}>
          <strong>Required:</strong> Add at least 1 complete project to proceed. 
          {!isProjectRequirementMet && ` Currently ${validProjectsCount}/1 complete projects.`}
          {isProjectRequirementMet && ` ✓ You have ${validProjectsCount} complete project${validProjectsCount > 1 ? 's' : ''}.`}
        </AlertDescription>
      </Alert>

      {/* Projects Section */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-lg font-medium text-foreground">Your Projects</h3>
            <p className="text-sm text-muted-foreground">Showcase your technical skills and experience</p>
          </div>
          <Button 
            type="button" 
            onClick={addProject}
            disabled={formData.projects.length >= 5}
            data-testid="button-add-project"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Project {formData.projects.length < 5 && `(${formData.projects.length}/5)`}
          </Button>
        </div>
        
        <div className="space-y-6">
          {formData.projects.map((project, index) => (
            <Card key={index} className={`${isValidProject(project) ? 'border-green-200 bg-green-50/30' : 'border-orange-200 bg-orange-50/30'}`}>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center space-x-2">
                    <FolderOpen className="h-5 w-5" />
                    <span>Project {index + 1}</span>
                    {isValidProject(project) && <Badge variant="default" className="bg-green-100 text-green-800">Complete</Badge>}
                  </span>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => removeProject(index)}
                    data-testid={`button-remove-project-${index}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Basic Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-foreground mb-2 block">Project Title *</Label>
                    <Input
                      placeholder="E-commerce Website with React"
                      value={project.title}
                      onChange={(e) => updateProject(index, 'title', e.target.value)}
                      data-testid={`input-project-title-${index}`}
                    />
                  </div>
                  <div>
                    <Label className="text-foreground mb-2 block">Category *</Label>
                    <Select value={project.category} onValueChange={(value) => updateProject(index, 'category', value)}>
                      <SelectTrigger data-testid={`select-project-category-${index}`}>
                        <SelectValue placeholder="Select project category" />
                      </SelectTrigger>
                      <SelectContent>
                        {projectCategories.map((category) => (
                          <SelectItem key={category.value} value={category.value}>
                            <div className="flex items-center space-x-2">
                              <span>{category.icon}</span>
                              <span>{category.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <Label className="text-foreground mb-2 block">Description *</Label>
                  <Textarea
                    rows={3}
                    placeholder="Describe what this project does, the problem it solves, your role, and key achievements..."
                    value={project.description}
                    onChange={(e) => updateProject(index, 'description', e.target.value)}
                    className="resize-none"
                    data-testid={`textarea-project-description-${index}`}
                  />
                </div>

                {/* Project Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-foreground mb-2 block">Duration</Label>
                    <Select value={project.duration} onValueChange={(value) => updateProject(index, 'duration', value)}>
                      <SelectTrigger data-testid={`select-project-duration-${index}`}>
                        <SelectValue placeholder="How long did it take?" />
                      </SelectTrigger>
                      <SelectContent>
                        {projectDurations.map((duration) => (
                          <SelectItem key={duration.value} value={duration.value}>
                            {duration.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-foreground mb-2 block">Team Size</Label>
                    <Select value={project.teamSize} onValueChange={(value) => updateProject(index, 'teamSize', value)}>
                      <SelectTrigger data-testid={`select-project-team-${index}`}>
                        <SelectValue placeholder="Individual or team?" />
                      </SelectTrigger>
                      <SelectContent>
                        {teamSizes.map((size) => (
                          <SelectItem key={size.value} value={size.value}>
                            <div className="flex items-center space-x-2">
                              <Users className="h-4 w-4" />
                              <span>{size.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Links */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-foreground mb-2 block flex items-center space-x-1">
                      <Github className="h-4 w-4" />
                      <span>GitHub URL</span>
                    </Label>
                    <Input
                      type="url"
                      placeholder="https://github.com/username/project"
                      value={project.githubUrl || ''}
                      onChange={(e) => updateProject(index, 'githubUrl', e.target.value)}
                      data-testid={`input-project-github-${index}`}
                    />
                  </div>
                  <div>
                    <Label className="text-foreground mb-2 block flex items-center space-x-1">
                      <ExternalLink className="h-4 w-4" />
                      <span>Live Demo URL</span>
                    </Label>
                    <Input
                      type="url"
                      placeholder="https://your-project.com"
                      value={project.liveUrl || ''}
                      onChange={(e) => updateProject(index, 'liveUrl', e.target.value)}
                      data-testid={`input-project-live-${index}`}
                    />
                  </div>
                </div>

                {/* Skills Used */}
                <div>
                  <Label className="text-foreground mb-2 block">Skills & Technologies Used * (at least 1)</Label>
                  <div className="space-y-3">
                    <Select onValueChange={(value) => addSkillToProject(index, value)}>
                      <SelectTrigger data-testid={`select-project-skills-${index}`}>
                        <SelectValue placeholder="Add skills used in this project" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableSkillNames
                          .filter(skill => !project.skillsUsed.includes(skill))
                          .map((skill) => (
                            <SelectItem key={skill} value={skill}>
                              {skill}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    
                    {project.skillsUsed.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {project.skillsUsed.map((skill, skillIndex) => (
                          <Badge 
                            key={skillIndex} 
                            variant="secondary" 
                            className="flex items-center space-x-1"
                          >
                            <span>{skill}</span>
                            <button
                              type="button"
                              onClick={() => removeSkillFromProject(index, skill)}
                              className="ml-1 hover:text-destructive"
                            >
                              ×
                            </button>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* File Upload */}
                <div>
                  <Label className="text-foreground mb-2 block flex items-center space-x-1">
                    <Upload className="h-4 w-4" />
                    <span>Project Files (Optional)</span>
                  </Label>
                  <p className="text-xs text-muted-foreground mb-2">
                    Upload screenshots, diagrams, or documents (Images, PDFs, Text files up to 10MB each)
                  </p>
                  <Input
                    type="file"
                    multiple
                    accept="image/*,.pdf,.txt,.zip"
                    onChange={(e) => handleFileUpload(index, e.target.files)}
                    className="cursor-pointer"
                    data-testid={`input-project-files-${index}`}
                  />
                  
                  {project.files && project.files.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {project.files.map((file, fileIndex) => (
                        <div key={fileIndex} className="flex items-center justify-between p-2 bg-muted rounded">
                          <span className="text-sm truncate">{file.name}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFile(index, fileIndex)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          
          {formData.projects.length === 0 && (
            <div className="text-center py-12 border-2 border-dashed border-muted-foreground/25 rounded-lg">
              <FolderOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-4">No projects added yet</p>
              <Button onClick={addProject} variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Project
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Optional Portfolio Items */}
      <div className="space-y-6">
        {/* Video Introduction */}
        <Card className="p-6">
          <h3 className="text-lg font-medium text-foreground mb-4">Video Introduction (Optional)</h3>
          <Input
            type="url"
            placeholder="https://youtu.be/your-video or https://vimeo.com/your-video"
            value={formData.videoIntro}
            onChange={(e) => updateFormData({ videoIntro: e.target.value })}
            data-testid="input-video-intro"
          />
          <p className="text-sm text-muted-foreground mt-2">
            Share a 60-90 second video introducing yourself, your passion for technology, and career goals
          </p>
        </Card>

        {/* Psychometric Assessment */}
        <Card className="p-6">
          <h3 className="text-lg font-medium text-foreground mb-4">Assessment Results (Optional)</h3>
          <Input
            type="url"
            placeholder="Link to your personality/aptitude assessment results"
            value={formData.psychometricResults}
            onChange={(e) => updateFormData({ psychometricResults: e.target.value })}
            data-testid="input-psychometric"
          />
          <p className="text-sm text-muted-foreground mt-2">
            Link to results from personality tests, coding assessments, or aptitude evaluations
          </p>
        </Card>
      </div>

      {/* Project Guidelines */}
      <Card className="mt-6 p-6 bg-muted/30">
        <h4 className="font-medium text-foreground mb-3">Project Guidelines</h4>
        <div className="text-sm text-muted-foreground space-y-2">
          <p>• <strong>Quality over quantity:</strong> 1-3 well-documented projects are better than many incomplete ones</p>
          <p>• <strong>Show your process:</strong> Include challenges faced, solutions implemented, and lessons learned</p>
          <p>• <strong>Technical depth:</strong> Highlight specific technologies, frameworks, and methodologies used</p>
          <p>• <strong>Business impact:</strong> Explain the problem your project solves and its potential value</p>
          <p>• <strong>Code accessibility:</strong> Make sure GitHub repos are public or provide live demos</p>
        </div>
      </Card>
    </div>
  );
}