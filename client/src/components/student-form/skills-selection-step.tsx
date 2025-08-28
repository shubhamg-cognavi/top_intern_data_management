import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StudentFormData } from "@/pages/student-form";
import { cn } from "@/lib/utils";

interface SkillsSelectionStepProps {
  formData: StudentFormData;
  updateFormData: (updates: Partial<StudentFormData>) => void;
}

const technicalSkillsList = [
  { name: "Python", icon: "🐍" },
  { name: "JavaScript", icon: "🟨" },
  { name: "React", icon: "⚛️" },
  { name: "Node.js", icon: "🟢" },
  { name: "MongoDB", icon: "🍃" },
  { name: "MySQL", icon: "🐬" },
  { name: "Java", icon: "☕" },
  { name: "Android", icon: "🤖" },
  { name: "Git", icon: "📝" },
  { name: "Data Analysis", icon: "📊" },
  { name: "Machine Learning", icon: "🧠" },
  { name: "AWS", icon: "☁️" }
];

const softSkillsList = [
  { name: "Communication", icon: "💬" },
  { name: "Teamwork", icon: "👥" },
  { name: "Problem Solving", icon: "💡" },
  { name: "Leadership", icon: "👑" },
  { name: "Time Management", icon: "⏰" },
  { name: "Critical Thinking", icon: "🧠" },
  { name: "Adaptability", icon: "🔄" },
  { name: "Attention to Detail", icon: "👁️" }
];

export default function SkillsSelectionStep({ formData, updateFormData }: SkillsSelectionStepProps) {
  const toggleTechnicalSkill = (skill: string) => {
    const currentSkills = formData.technicalSkills;
    if (currentSkills.includes(skill)) {
      updateFormData({
        technicalSkills: currentSkills.filter(s => s !== skill)
      });
    } else if (currentSkills.length < 5) {
      updateFormData({
        technicalSkills: [...currentSkills, skill]
      });
    }
  };

  const toggleSoftSkill = (skill: string) => {
    const currentSkills = formData.softSkills;
    if (currentSkills.includes(skill)) {
      updateFormData({
        softSkills: currentSkills.filter(s => s !== skill)
      });
    } else {
      updateFormData({
        softSkills: [...currentSkills, skill]
      });
    }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold text-foreground mb-6">Technical & Soft Skills</h2>
      
      {/* Technical Skills */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-foreground">Technical Skills (Select up to 5)</h3>
          <Badge variant="secondary" data-testid="badge-technical-count">
            {formData.technicalSkills.length}/5
          </Badge>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {technicalSkillsList.map((skill) => (
            <Button
              key={skill.name}
              type="button"
              variant={formData.technicalSkills.includes(skill.name) ? "default" : "outline"}
              className={cn(
                "justify-start h-auto p-3 transition-all hover:scale-105",
                formData.technicalSkills.includes(skill.name) && "bg-primary text-primary-foreground"
              )}
              onClick={() => toggleTechnicalSkill(skill.name)}
              data-testid={`skill-technical-${skill.name.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <span className="mr-2">{skill.icon}</span>
              {skill.name}
            </Button>
          ))}
        </div>
      </div>

      {/* Soft Skills */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-foreground">Soft Skills (Minimum 2 required)</h3>
          <Badge 
            variant={formData.softSkills.length >= 2 ? "default" : "destructive"}
            data-testid="badge-soft-count"
          >
            {formData.softSkills.length} selected {formData.softSkills.length < 2 && "(need 2+)"}
          </Badge>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {softSkillsList.map((skill) => (
            <Button
              key={skill.name}
              type="button"
              variant={formData.softSkills.includes(skill.name) ? "default" : "outline"}
              className={cn(
                "justify-start h-auto p-3 transition-all hover:scale-105",
                formData.softSkills.includes(skill.name) && "bg-primary text-primary-foreground"
              )}
              onClick={() => toggleSoftSkill(skill.name)}
              data-testid={`skill-soft-${skill.name.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <span className="mr-2">{skill.icon}</span>
              {skill.name}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
