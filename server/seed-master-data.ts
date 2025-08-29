import { db } from "./db";
import { universities, courses, skillsMaster } from "@shared/schema";
import { eq } from "drizzle-orm";

// Enhanced skill mapping data with more precise academic stream connections
const skillsData = [
  // Computer Science & Software Engineering Skills
  {
    name: "JavaScript",
    category: "technical",
    subcategory: "Programming Languages",
    relevantCourses: [
      "Computer Science", "Information Technology", "Software Engineering", 
      "Computer Engineering", "Web Development", "Full Stack Development",
      "Frontend Development", "Backend Development"
    ],
    relevantRoles: ["software_development", "ui_ux_design", "product_management"]
  },
  {
    name: "Python",
    category: "technical",
    subcategory: "Programming Languages",
    relevantCourses: [
      "Computer Science", "Data Science", "Information Technology", 
      "Software Engineering", "Artificial Intelligence", "Machine Learning",
      "Computer Engineering", "Electronics Engineering", "Data Analytics"
    ],
    relevantRoles: ["software_development", "data_science", "research"]
  },
  {
    name: "Java",
    category: "technical",
    subcategory: "Programming Languages",
    relevantCourses: [
      "Computer Science", "Information Technology", "Software Engineering",
      "Computer Engineering", "Electronics Engineering"
    ],
    relevantRoles: ["software_development", "quality_assurance"]
  },
  {
    name: "React",
    category: "technical",
    subcategory: "Frontend Frameworks",
    relevantCourses: [
      "Computer Science", "Information Technology", "Web Development",
      "Frontend Development", "Full Stack Development", "UI/UX Design"
    ],
    relevantRoles: ["software_development", "ui_ux_design"]
  },
  {
    name: "Node.js",
    category: "technical",
    subcategory: "Backend Technologies",
    relevantCourses: [
      "Computer Science", "Information Technology", "Backend Development",
      "Full Stack Development", "Software Engineering"
    ],
    relevantRoles: ["software_development"]
  },
  {
    name: "SQL",
    category: "technical",
    subcategory: "Databases",
    relevantCourses: [
      "Computer Science", "Information Technology", "Data Science",
      "Software Engineering", "Business Analytics", "Data Analytics",
      "Management Information Systems", "Computer Engineering"
    ],
    relevantRoles: ["software_development", "data_science", "business_analyst"]
  },
  {
    name: "Machine Learning",
    category: "technical",
    subcategory: "AI/ML",
    relevantCourses: [
      "Computer Science", "Data Science", "Artificial Intelligence",
      "Machine Learning", "Electronics Engineering", "Mathematics",
      "Statistics", "Physics"
    ],
    relevantRoles: ["data_science", "research"]
  },
  {
    name: "Data Analysis",
    category: "technical",
    subcategory: "Data Science",
    relevantCourses: [
      "Data Science", "Statistics", "Mathematics", "Economics",
      "Business Analytics", "Data Analytics", "Computer Science",
      "Market Research", "Psychology"
    ],
    relevantRoles: ["data_science", "business_analyst", "research"]
  },
  {
    name: "Figma",
    category: "technical",
    subcategory: "Design Tools",
    relevantCourses: [
      "UI/UX Design", "Graphic Design", "Visual Communication",
      "Product Design", "Industrial Design", "Fine Arts",
      "Digital Media", "Computer Science"
    ],
    relevantRoles: ["ui_ux_design", "product_management"]
  },
  {
    name: "Adobe Photoshop",
    category: "technical",
    subcategory: "Design Tools",
    relevantCourses: [
      "Graphic Design", "Visual Communication", "Fine Arts",
      "Digital Media", "Photography", "UI/UX Design",
      "Marketing", "Advertising"
    ],
    relevantRoles: ["ui_ux_design", "digital_marketing", "content_writing"]
  },

  // Business & Management Skills
  {
    name: "Digital Marketing",
    category: "technical",
    subcategory: "Marketing",
    relevantCourses: [
      "Marketing", "Business Administration", "Mass Communication",
      "Digital Marketing", "Advertising", "Commerce",
      "Management Studies", "Economics"
    ],
    relevantRoles: ["digital_marketing", "business_analyst", "sales"]
  },
  {
    name: "SEO/SEM",
    category: "technical",
    subcategory: "Marketing",
    relevantCourses: [
      "Marketing", "Digital Marketing", "Business Administration",
      "Mass Communication", "Computer Science", "Information Technology"
    ],
    relevantRoles: ["digital_marketing", "content_writing"]
  },
  {
    name: "Google Analytics",
    category: "technical",
    subcategory: "Analytics",
    relevantCourses: [
      "Marketing", "Digital Marketing", "Business Analytics",
      "Data Analytics", "Business Administration", "Statistics"
    ],
    relevantRoles: ["digital_marketing", "business_analyst", "data_science"]
  },
  {
    name: "Financial Analysis",
    category: "technical",
    subcategory: "Finance",
    relevantCourses: [
      "Finance", "Accounting", "Economics", "Business Administration",
      "Commerce", "Financial Engineering", "Mathematics", "Statistics"
    ],
    relevantRoles: ["business_analyst", "consulting"]
  },
  {
    name: "Excel/Spreadsheets",
    category: "technical",
    subcategory: "Office Tools",
    relevantCourses: [
      "Business Administration", "Finance", "Accounting", "Economics",
      "Commerce", "Data Analytics", "Statistics", "Management Studies",
      "Operations Research"
    ],
    relevantRoles: ["business_analyst", "data_science", "consulting", "hr"]
  },

  // Engineering Skills
  {
    name: "AutoCAD",
    category: "technical",
    subcategory: "Engineering Tools",
    relevantCourses: [
      "Mechanical Engineering", "Civil Engineering", "Electrical Engineering",
      "Architecture", "Industrial Design", "Automotive Engineering"
    ],
    relevantRoles: ["research", "consulting"]
  },
  {
    name: "MATLAB",
    category: "technical",
    subcategory: "Engineering Tools",
    relevantCourses: [
      "Electrical Engineering", "Electronics Engineering", "Mechanical Engineering",
      "Computer Engineering", "Mathematics", "Physics", "Control Systems"
    ],
    relevantRoles: ["research", "data_science"]
  },
  {
    name: "Circuit Design",
    category: "technical",
    subcategory: "Electronics",
    relevantCourses: [
      "Electronics Engineering", "Electrical Engineering", "Computer Engineering",
      "Instrumentation Engineering", "Communication Engineering"
    ],
    relevantRoles: ["research", "quality_assurance"]
  },

  // Soft Skills with Enhanced Mapping
  {
    name: "Communication",
    category: "soft",
    subcategory: "Interpersonal",
    relevantCourses: [
      "Mass Communication", "Journalism", "English Literature", "Psychology",
      "Business Administration", "Marketing", "Public Relations", "Law",
      "Social Work", "Education", "Philosophy"
    ],
    relevantRoles: ["digital_marketing", "content_writing", "hr", "sales", "consulting"]
  },
  {
    name: "Leadership",
    category: "soft",
    subcategory: "Management",
    relevantCourses: [
      "Business Administration", "Management Studies", "Psychology",
      "Political Science", "Public Administration", "Economics",
      "Human Resource Management", "Organizational Behavior"
    ],
    relevantRoles: ["product_management", "consulting", "hr", "business_analyst"]
  },
  {
    name: "Problem Solving",
    category: "soft",
    subcategory: "Analytical",
    relevantCourses: [
      "Computer Science", "Mathematics", "Engineering", "Physics",
      "Philosophy", "Psychology", "Economics", "Operations Research",
      "Statistics", "Logic"
    ],
    relevantRoles: ["software_development", "data_science", "consulting", "research", "quality_assurance"]
  },
  {
    name: "Team Collaboration",
    category: "soft",
    subcategory: "Interpersonal",
    relevantCourses: [
      "Psychology", "Business Administration", "Management Studies",
      "Social Work", "Human Resource Management", "Organizational Behavior",
      "Sports Management", "Education"
    ],
    relevantRoles: ["software_development", "product_management", "hr", "consulting", "ui_ux_design"]
  },
  {
    name: "Critical Thinking",
    category: "soft",
    subcategory: "Analytical",
    relevantCourses: [
      "Philosophy", "Psychology", "Mathematics", "Economics",
      "Political Science", "Sociology", "Law", "Research Methods",
      "Statistics", "Logic"
    ],
    relevantRoles: ["data_science", "business_analyst", "research", "consulting", "quality_assurance"]
  },
  {
    name: "Creative Thinking",
    category: "soft",
    subcategory: "Creative",
    relevantCourses: [
      "Fine Arts", "Graphic Design", "UI/UX Design", "Architecture",
      "Industrial Design", "Creative Writing", "Advertising",
      "Product Design", "Fashion Design"
    ],
    relevantRoles: ["ui_ux_design", "digital_marketing", "content_writing", "product_management"]
  },
  {
    name: "Adaptability",
    category: "soft",
    subcategory: "Personal",
    relevantCourses: [
      "Psychology", "Management Studies", "Anthropology", "Sociology",
      "International Studies", "Business Administration", "Education"
    ],
    relevantRoles: ["software_development", "consulting", "hr", "sales", "product_management"]
  },
  {
    name: "Time Management",
    category: "soft",
    subcategory: "Personal",
    relevantCourses: [
      "Management Studies", "Business Administration", "Psychology",
      "Operations Research", "Industrial Engineering", "Project Management"
    ],
    relevantRoles: ["product_management", "consulting", "business_analyst", "quality_assurance"]
  },
  {
    name: "Customer Service",
    category: "soft",
    subcategory: "Service",
    relevantCourses: [
      "Business Administration", "Marketing", "Psychology", "Hospitality Management",
      "Retail Management", "Human Resource Management", "Public Relations"
    ],
    relevantRoles: ["sales", "hr", "digital_marketing"]
  },
  {
    name: "Negotiation",
    category: "soft",
    subcategory: "Interpersonal",
    relevantCourses: [
      "Business Administration", "Law", "Psychology", "Economics",
      "Political Science", "International Relations", "Sales Management"
    ],
    relevantRoles: ["sales", "consulting", "business_analyst", "hr"]
  }
];

// Enhanced course data with better categorization
const coursesData = [
  // Engineering - Computer Science Stream
  { name: "Computer Science", degree: "bachelor", category: "Engineering", priority: 1 },
  { name: "Information Technology", degree: "bachelor", category: "Engineering", priority: 2 },
  { name: "Software Engineering", degree: "bachelor", category: "Engineering", priority: 3 },
  { name: "Computer Engineering", degree: "bachelor", category: "Engineering", priority: 4 },
  { name: "Electronics Engineering", degree: "bachelor", category: "Engineering", priority: 5 },
  { name: "Electrical Engineering", degree: "bachelor", category: "Engineering", priority: 6 },

  // Engineering - Other Streams
  { name: "Mechanical Engineering", degree: "bachelor", category: "Engineering", priority: 7 },
  { name: "Civil Engineering", degree: "bachelor", category: "Engineering", priority: 8 },
  { name: "Chemical Engineering", degree: "bachelor", category: "Engineering", priority: 9 },
  { name: "Aerospace Engineering", degree: "bachelor", category: "Engineering", priority: 10 },

  // Business & Management
  { name: "Business Administration", degree: "bachelor", category: "Business", priority: 11 },
  { name: "Management Studies", degree: "bachelor", category: "Business", priority: 12 },
  { name: "Finance", degree: "bachelor", category: "Business", priority: 13 },
  { name: "Marketing", degree: "bachelor", category: "Business", priority: 14 },
  { name: "Accounting", degree: "bachelor", category: "Business", priority: 15 },
  { name: "Economics", degree: "bachelor", category: "Business", priority: 16 },
  { name: "Commerce", degree: "bachelor", category: "Business", priority: 17 },

  // Data & Analytics
  { name: "Data Science", degree: "bachelor", category: "Technology", priority: 18 },
  { name: "Data Analytics", degree: "bachelor", category: "Technology", priority: 19 },
  { name: "Statistics", degree: "bachelor", category: "Science", priority: 20 },
  { name: "Mathematics", degree: "bachelor", category: "Science", priority: 21 },

  // Design & Creative
  { name: "UI/UX Design", degree: "bachelor", category: "Design", priority: 22 },
  { name: "Graphic Design", degree: "bachelor", category: "Design", priority: 23 },
  { name: "Product Design", degree: "bachelor", category: "Design", priority: 24 },
  { name: "Architecture", degree: "bachelor", category: "Design", priority: 25 },
  { name: "Fine Arts", degree: "bachelor", category: "Arts", priority: 26 },

  // Communication & Media
  { name: "Mass Communication", degree: "bachelor", category: "Media", priority: 27 },
  { name: "Journalism", degree: "bachelor", category: "Media", priority: 28 },
  { name: "Digital Media", degree: "bachelor", category: "Media", priority: 29 },
  { name: "Public Relations", degree: "bachelor", category: "Media", priority: 30 },

  // Sciences
  { name: "Physics", degree: "bachelor", category: "Science", priority: 31 },
  { name: "Chemistry", degree: "bachelor", category: "Science", priority: 32 },
  { name: "Biology", degree: "bachelor", category: "Science", priority: 33 },
  { name: "Psychology", degree: "bachelor", category: "Science", priority: 34 },

  // Master's Degree Courses
  { name: "Computer Science", degree: "master", category: "Engineering", priority: 35 },
  { name: "Data Science", degree: "master", category: "Technology", priority: 36 },
  { name: "Business Administration", degree: "master", category: "Business", priority: 37 },
  { name: "Information Technology", degree: "master", category: "Engineering", priority: 38 },
  { name: "Digital Marketing", degree: "master", category: "Business", priority: 39 },
  { name: "Product Management", degree: "master", category: "Business", priority: 40 },

  // PhD Courses
  { name: "Computer Science", degree: "phd", category: "Engineering", priority: 41 },
  { name: "Data Science", degree: "phd", category: "Technology", priority: 42 },
  { name: "Management Studies", degree: "phd", category: "Business", priority: 43 },
  { name: "Psychology", degree: "phd", category: "Science", priority: 44 }
];

// Enhanced university data
const universitiesData = [
  // Premier Technical Institutes (Highest Priority)
  { name: "Indian Institute of Technology Delhi", shortName: "IIT Delhi", location: "Delhi", type: "iit", priority: 1 },
  { name: "Indian Institute of Technology Bombay", shortName: "IIT Bombay", location: "Mumbai", type: "iit", priority: 2 },
  { name: "Indian Institute of Technology Madras", shortName: "IIT Madras", location: "Chennai", type: "iit", priority: 3 },
  { name: "Indian Institute of Technology Kanpur", shortName: "IIT Kanpur", location: "Kanpur", type: "iit", priority: 4 },
  { name: "Indian Institute of Technology Kharagpur", shortName: "IIT Kharagpur", location: "Kharagpur", type: "iit", priority: 5 },

  // NITs
  { name: "National Institute of Technology Trichy", shortName: "NIT Trichy", location: "Tiruchirappalli", type: "nit", priority: 6 },
  { name: "National Institute of Technology Warangal", shortName: "NIT Warangal", location: "Warangal", type: "nit", priority: 7 },
  { name: "National Institute of Technology Karnataka", shortName: "NIT Karnataka", location: "Surathkal", type: "nit", priority: 8 },

  // IIITs
  { name: "International Institute of Information Technology Hyderabad", shortName: "IIIT Hyderabad", location: "Hyderabad", type: "iiit", priority: 9 },
  { name: "International Institute of Information Technology Bangalore", shortName: "IIIT Bangalore", location: "Bangalore", type: "iiit", priority: 10 },

  // Premier Management Institutes
  { name: "Indian Institute of Management Ahmedabad", shortName: "IIM Ahmedabad", location: "Ahmedabad", type: "institute", priority: 11 },
  { name: "Indian Institute of Management Bangalore", shortName: "IIM Bangalore", location: "Bangalore", type: "institute", priority: 12 },
  { name: "Indian Institute of Management Calcutta", shortName: "IIM Calcutta", location: "Kolkata", type: "institute", priority: 13 },

  // Major State Universities
  { name: "Delhi University", shortName: "DU", location: "Delhi", type: "university", priority: 14 },
  { name: "Jawaharlal Nehru University", shortName: "JNU", location: "Delhi", type: "university", priority: 15 },
  { name: "University of Mumbai", shortName: "Mumbai University", location: "Mumbai", type: "university", priority: 16 },
  { name: "University of Pune", shortName: "Pune University", location: "Pune", type: "university", priority: 17 },
  { name: "Anna University", shortName: "Anna University", location: "Chennai", type: "university", priority: 18 },

  // Goa Institutes (Higher Priority for Local Context)
  { name: "Goa University", shortName: "GU", location: "Goa", type: "university", priority: 19 },
  { name: "National Institute of Technology Goa", shortName: "NIT Goa", location: "Goa", type: "nit", priority: 20 },
  { name: "Birla Institute of Technology and Science, Pilani - Goa Campus", shortName: "BITS Goa", location: "Goa", type: "institute", priority: 21 },
  { name: "Goa Institute of Management", shortName: "GIM", location: "Goa", type: "institute", priority: 22 },

  // Private Universities
  { name: "Vellore Institute of Technology", shortName: "VIT", location: "Vellore", type: "institute", priority: 23 },
  { name: "SRM Institute of Science and Technology", shortName: "SRM", location: "Chennai", type: "institute", priority: 24 },
  { name: "Manipal Academy of Higher Education", shortName: "Manipal", location: "Manipal", type: "university", priority: 25 }
];

export async function seedMasterData() {
  try {
    console.log("Starting master data seeding...");

    // Seed universities
    console.log("Seeding universities...");
    for (const university of universitiesData) {
      const existingUniversity = await db.select().from(universities)
        .where(eq(universities.name, university.name));
      
      if (existingUniversity.length === 0) {
        await db.insert(universities).values(university);
        console.log(`✓ Added university: ${university.name}`);
      }
    }

    // Seed courses
    console.log("Seeding courses...");
    for (const course of coursesData) {
      const existingCourse = await db.select().from(courses)
        .where(eq(courses.name, course.name));
      
      if (existingCourse.length === 0) {
        await db.insert(courses).values(course);
        console.log(`✓ Added course: ${course.name} (${course.degree})`);
      }
    }

    // Seed skills with enhanced mapping
    console.log("Seeding skills with enhanced academic stream mapping...");
    for (const skill of skillsData) {
      const existingSkill = await db.select().from(skillsMaster)
        .where(eq(skillsMaster.name, skill.name));
      
      if (existingSkill.length === 0) {
        await db.insert(skillsMaster).values(skill);
        console.log(`✓ Added skill: ${skill.name} (${skill.category} - ${skill.subcategory})`);
        console.log(`  Relevant courses: ${skill.relevantCourses.slice(0, 3).join(', ')}${skill.relevantCourses.length > 3 ? '...' : ''}`);
      }
    }

    console.log("Master data seeding completed successfully!");
    console.log(`Total: ${universitiesData.length} universities, ${coursesData.length} courses, ${skillsData.length} skills`);

  } catch (error) {
    console.error("Error seeding master data:", error);
    throw error;
  }
}

// Run seed if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedMasterData().then(() => process.exit(0));
}