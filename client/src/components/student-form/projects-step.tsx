import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { StudentFormData } from "@/pages/student-form";
import { Plus, Trash2 } from "lucide-react";

interface ProjectsStepProps {
  formData: StudentFormData;
  updateFormData: (updates: Partial<StudentFormData>) => void;
}

export default function ProjectsStep({ formData, updateFormData }: ProjectsStepProps) {
  const addProject = () => {
    updateFormData({
      projects: [...formData.projects, { title: '', description: '', link: '' }]
    });
  };

  const removeProject = (index: number) => {
    updateFormData({
      projects: formData.projects.filter((_, i) => i !== index)
    });
  };

  const updateProject = (index: number, field: string, value: string) => {
    const updatedProjects = formData.projects.map((project, i) => 
      i === index ? { ...project, [field]: value } : project
    );
    updateFormData({ projects: updatedProjects });
  };

  return (
    <div>
      <h2 className="text-xl font-semibold text-foreground mb-6">Projects & Portfolio</h2>
      
      {/* Video Introduction */}
      <div className="mb-8">
        <Label htmlFor="videoIntro" className="text-foreground mb-2 block">
          Video Introduction (Optional)
        </Label>
        <Input
          id="videoIntro"
          type="url"
          placeholder="https://youtu.be/your-video or https://vimeo.com/your-video"
          value={formData.videoIntro}
          onChange={(e) => updateFormData({ videoIntro: e.target.value })}
          data-testid="input-video-intro"
        />
        <p className="text-sm text-muted-foreground mt-2">
          Share a 60-90 second video introducing yourself and your goals
        </p>
      </div>

      {/* Psychometric Assessment */}
      <div className="mb-8">
        <Label htmlFor="psychometricResults" className="text-foreground mb-2 block">
          Psychometric Assessment Results (Optional)
        </Label>
        <Input
          id="psychometricResults"
          type="url"
          placeholder="Link to your assessment results"
          value={formData.psychometricResults}
          onChange={(e) => updateFormData({ psychometricResults: e.target.value })}
          data-testid="input-psychometric"
        />
        <p className="text-sm text-muted-foreground mt-2">
          Link to results from personality or aptitude tests
        </p>
      </div>

      {/* Projects Section */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <Label className="text-foreground text-sm font-medium">Projects</Label>
          <Button 
            type="button" 
            variant="outline" 
            onClick={addProject}
            data-testid="button-add-project"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Project
          </Button>
        </div>
        
        <div className="space-y-4">
          {formData.projects.map((project, index) => (
            <Card key={index} className="bg-muted/50">
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <Label className="text-foreground mb-2 block">Project Title *</Label>
                    <Input
                      placeholder="My Awesome Project"
                      value={project.title}
                      onChange={(e) => updateProject(index, 'title', e.target.value)}
                      data-testid={`input-project-title-${index}`}
                    />
                  </div>
                  <div>
                    <Label className="text-foreground mb-2 block">Project Link</Label>
                    <Input
                      type="url"
                      placeholder="https://github.com/username/project"
                      value={project.link || ''}
                      onChange={(e) => updateProject(index, 'link', e.target.value)}
                      data-testid={`input-project-link-${index}`}
                    />
                  </div>
                </div>
                <div className="mb-4">
                  <Label className="text-foreground mb-2 block">Description *</Label>
                  <Textarea
                    rows={3}
                    placeholder="Briefly describe what this project does and the technologies used..."
                    value={project.description}
                    onChange={(e) => updateProject(index, 'description', e.target.value)}
                    className="resize-none"
                    data-testid={`textarea-project-description-${index}`}
                  />
                </div>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => removeProject(index)}
                  data-testid={`button-remove-project-${index}`}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Remove Project
                </Button>
              </CardContent>
            </Card>
          ))}
          
          {formData.projects.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <p>No projects added yet. Click "Add Project" to get started.</p>
            </div>
          )}
        </div>
        
        <p className="text-sm text-muted-foreground mt-4">
          Add 2-5 projects that showcase your skills and experience
        </p>
      </div>
    </div>
  );
}
