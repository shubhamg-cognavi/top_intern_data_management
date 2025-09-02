import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Students table with comprehensive profile data
export const students = pgTable("students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false), // Email verification status
  emailVerificationToken: text("email_verification_token"), // Token for email verification
  emailVerificationExpiry: timestamp("email_verification_expiry"), // Token expiry time
  password: text("password"), // For student authentication - optional for existing students
  phone: text("phone").notNull(),
  university: text("university").notNull(),
  
  // Enhanced academic info with proper degree tracking
  degree: text("degree"), // 'bachelor', 'master', 'phd'
  course: text("course"),
  year: text("year"), // Graduation year - keeping existing field
  
  // Skills with new proficiency system
  hardSkills: jsonb("hard_skills").$type<Array<{
    skillId: string; // Reference to skillsMaster.id
    skillName: string; // For display purposes
    proficiency: 'know_about' | 'can_use' | 'can_teach'; // New 3-level system
  }>>().default([]),
  softSkills: jsonb("soft_skills").$type<Array<{
    skillId: string; // Reference to skillsMaster.id
    skillName: string; // For display purposes
    proficiency: 'know_about' | 'can_use' | 'can_teach'; // New 3-level system
  }>>().default([]),
  
  // Comprehensive internship preferences
  internshipRole: text("internship_role"), // Maps to recruiter taxonomy
  internshipMode: text("internship_mode"), // 'remote', 'in_office', 'hybrid'
  internshipCity: text("internship_city"), // For in-office preferences
  internshipDuration: text("internship_duration"), // '1_month', '3_months', '6_months'
  stipendExpectation: integer("stipend_expectation"), // Monthly amount in INR
  
  // Legacy availability fields (maintain compatibility)
  startDate: text("start_date"), // 'immediate', 'within_month', 'specific'
  specificStartDate: text("specific_start_date"),
  duration: text("duration"), // '1_month', 'up_to_6_months', 'longer'
  preferredRoles: jsonb("preferred_roles").$type<string[]>().default([]),
  
  // Enhanced portfolio with file support
  profilePhoto: text("profile_photo"), // Professional headshot URL
  videoIntro: text("video_intro"),
  videoResumeApproved: boolean("video_resume_approved").default(false), // Admin approval for video resume
  psychometricResults: text("psychometric_results"),
  projects: jsonb("projects").$type<Array<{
    title: string;
    description: string;
    skillsUsed: string[];
    link?: string;
    fileUrl?: string;
    fileName?: string;
  }>>().default([]),
  
  // Resume
  resumeUrl: text("resume_url"),
  resumeFileName: text("resume_file_name"),
  
  // Profile completion and badge system
  profileCompletionScore: integer("profile_completion_score").default(0), // 0-100
  badges: jsonb("badges").$type<string[]>().default([]), // ['elite_pool', 'verified_profile', etc.]
  profileUnlocks: jsonb("profile_unlocks").$type<string[]>().default([]), // ['recruiter_visible', 'assessment_eligible', etc.]
  
  // Ranking and qualification system
  overallRank: integer("overall_rank"), // Student's rank among all applicants (1-5090)
  isQualified: boolean("is_qualified").default(false), // Qualified for internship program
  qualificationScore: integer("qualification_score").default(0), // Score out of 100
  positionRankings: jsonb("position_rankings").$type<Array<{
    position: string; // Position name
    rank: number; // Rank for this specific position
    isTopHundred: boolean; // Whether in top 100 for this position
  }>>().default([]),
  improvementAreas: jsonb("improvement_areas").$type<Array<{
    area: string; // Skill/area name
    category: 'hard_skills' | 'soft_skills' | 'experience' | 'portfolio' | 'assessment';
    description: string; // What's missing or needs improvement
    priority: 'high' | 'medium' | 'low';
  }>>().default([]),
  
  // Additional profile sections
  achievements: jsonb("achievements").$type<Array<{
    type: 'award' | 'competition' | 'presentation' | 'certification' | 'publication' | 'other';
    title: string;
    description: string;
    organization?: string;
    date?: string;
    url?: string;
  }>>().default([]),
  extracurriculars: jsonb("extracurriculars").$type<Array<{
    type: 'club' | 'volunteering' | 'leadership' | 'sports' | 'cultural' | 'other';
    name: string;
    role?: string;
    description: string;
    organization?: string;
    startDate?: string;
    endDate?: string;
  }>>().default([]),
  languages: jsonb("languages").$type<Array<{
    language: string;
    proficiency: 'basic' | 'intermediate' | 'advanced' | 'native';
  }>>().default([]),
  
  // Status tracking
  status: text("status").notNull().default("invited"), // 'invited', 'applied', 'under_review', 'accepted', 'live', 'review_required', 'draft'
  appliedAt: timestamp("applied_at"),
  
  // Message permissions and communication
  canSendMessages: boolean("can_send_messages").default(false),
  
  // Availability tracking
  availabilityStartDate: timestamp("availability_start_date"),
  availabilityEndDate: timestamp("availability_end_date"),
  availabilityConfirmedAt: timestamp("availability_confirmed_at"),
  availabilityExpired: boolean("availability_expired").default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  lastLoginAt: timestamp("last_login_at"),
});

// Admins table for authentication
export const admins = pgTable("admins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Notifications table for admin-to-student messaging
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => students.id),
  adminId: varchar("admin_id").notNull().references(() => admins.id),
  title: text("title").notNull(),
  message: text("message").notNull(),
  read: boolean("read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Assessment links configuration table (managed by admin)
export const assessmentLinks = pgTable("assessment_links", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(), // 'video_resume' or 'psychometric_test'
  title: text("title").notNull(),
  url: text("url").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Universities table with search optimization
export const universities = pgTable("universities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  shortName: text("short_name"), // Common abbreviations/acronyms
  location: text("location"),
  type: text("type"), // 'university', 'college', 'institute', 'iit', 'nit', 'iiit'
  priority: integer("priority").default(100), // Lower number = higher priority (popular universities)
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Courses table for structured course selection
export const courses = pgTable("courses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  degree: text("degree").notNull(), // 'bachelor', 'master', 'phd'
  category: text("category"), // 'engineering', 'business', 'arts', 'science'
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Available Roles table for internship roles management
export const availableRoles = pgTable("available_roles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // Role name like "Software Development", "Data Science"
  description: text("description"), // Detailed description of the role
  icon: text("icon").default("💼"), // Emoji or icon for the role
  category: text("category").notNull().default("technical"), // 'technical', 'business', 'creative', 'research'
  isActive: boolean("is_active").default(true), // Whether the role is currently available
  displayOrder: integer("display_order").default(0), // For ordering in UI
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Enhanced skills master table with parent-child relationships
export const skillsMaster = pgTable("skills_master", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  masterId: text("master_id").unique(), // External ID from CSV (sk_12345abcde)
  name: text("name").notNull(),
  verified: boolean("verified").default(false),
  description: text("description"),
  category: text("category").notNull(), // 'Technology', 'Soft Skill', 'Hard Skill'
  skillType: text("skill_type"), // 'Programming Language', 'Framework', 'Software', 'Methodology', etc.
  marketDemand: text("market_demand"), // 'High', 'Medium', 'Low'
  aliases: jsonb("aliases").$type<string[]>().default([]), // Alternative names for the skill
  parentSkill: text("parent_skill"), // Reference to parent skill name
  childSkills: jsonb("child_skills").$type<string[]>().default([]), // Array of child skill names
  ecosystem: jsonb("ecosystem").$type<string[]>().default([]), // Related technologies/tools
  careerPaths: jsonb("career_paths").$type<string[]>().default([]), // Relevant career paths
  // milestones: jsonb("milestones").$type<Array<{level: string; text: string}>>().default([]), // Skill milestones by level
  // assessments: jsonb("assessments").$type<string[]>().default([]), // Assessment methods
  relevantCourses: jsonb("relevant_courses").$type<string[]>().default([]), // Course IDs where this skill is relevant
  relevantRoles: jsonb("relevant_roles").$type<string[]>().default([]), // Role types where this skill is relevant
  // isHidden: boolean("is_hidden").default(false), // Hide from skill selection
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  // lastUpdated: timestamp("last_updated").defaultNow(),
});

// Interview requests table for dashboard
export const interviewRequests = pgTable("interview_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => students.id),
  recruiterName: text("recruiter_name").notNull(),
  companyName: text("company_name").notNull(),
  roleTitle: text("role_title").notNull(),
  stipend: integer("stipend"), // Monthly stipend offered
  description: text("description"),
  status: text("status").default("pending"), // 'pending', 'accepted', 'declined', 'rescheduled'
  scheduledAt: timestamp("scheduled_at"),
  studentResponse: text("student_response"), // For decline/reschedule remarks
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Student OTP codes for authentication
export const studentOTPs = pgTable("student_otps", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull(),
  otpCode: text("otp_code").notNull(), // 4-digit code
  expiresAt: timestamp("expires_at").notNull(),
  isUsed: boolean("is_used").default(false),
  attempts: integer("attempts").default(0), // Track failed attempts
  createdAt: timestamp("created_at").defaultNow(),
});

// Messages table for bidirectional chat between admin and students
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => students.id),
  adminId: varchar("admin_id").notNull().references(() => admins.id),
  content: text("content").notNull(),
  senderType: text("sender_type").notNull(), // 'admin' or 'student'
  senderId: varchar("sender_id").notNull(), // ID of the sender (admin or student)
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Activity logs table for tracking student actions and admin visibility
export const activityLogs = pgTable("activity_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").references(() => students.id), // null for non-student activities
  adminId: varchar("admin_id").references(() => admins.id), // null for student activities
  activityType: text("activity_type").notNull(), // 'student_signup', 'profile_updated', 'application_submitted', 'status_changed', etc.
  description: text("description").notNull(), // Human readable description
  metadata: jsonb("metadata").$type<Record<string, any>>().default({}), // Additional data about the activity
  ipAddress: text("ip_address"), // For security tracking
  userAgent: text("user_agent"), // Browser/device info
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const studentsRelations = relations(students, ({ many }) => ({
  notifications: many(notifications),
  activityLogs: many(activityLogs),
}));

export const adminsRelations = relations(admins, ({ many }) => ({
  notifications: many(notifications),
  activityLogs: many(activityLogs),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  student: one(students, {
    fields: [notifications.studentId],
    references: [students.id],
  }),
  admin: one(admins, {
    fields: [notifications.adminId],
    references: [admins.id],
  }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  student: one(students, {
    fields: [messages.studentId],
    references: [students.id],
  }),
  admin: one(admins, {
    fields: [messages.adminId],
    references: [admins.id],
  }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  student: one(students, {
    fields: [activityLogs.studentId],
    references: [students.id],
  }),
  admin: one(admins, {
    fields: [activityLogs.adminId],
    references: [admins.id],
  }),
}));

// Insert schemas
export const insertStudentSchema = createInsertSchema(students).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastLoginAt: true,
}).extend({
  // Make projects optional for initial application
  projects: z.array(z.object({
    title: z.string(),
    description: z.string(),
    skillsUsed: z.array(z.string()),
    link: z.string().optional(),
    fileUrl: z.string().optional(),
    fileName: z.string().optional(),
  })).optional().default([]),
  // Make other fields optional for flexible application
  stipendExpectation: z.union([z.string(), z.number()]).optional().nullable().transform((val) => {
    if (typeof val === 'string') {
      const num = parseInt(val);
      return isNaN(num) ? null : num;
    }
    return val;
  }),
});

export const insertAdminSchema = createInsertSchema(admins).omit({
  id: true,
  createdAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({
  id: true,
  createdAt: true,
});

export const insertAssessmentLinkSchema = createInsertSchema(assessmentLinks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUniversitySchema = createInsertSchema(universities).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCourseSchema = createInsertSchema(courses).omit({
  id: true,
  createdAt: true,
});

export const insertSkillsMasterSchema = createInsertSchema(skillsMaster).omit({
  id: true,
  createdAt: true,
});

export const insertInterviewRequestSchema = createInsertSchema(interviewRequests).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStudentOTPSchema = createInsertSchema(studentOTPs).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

// Update schemas
export const updateStudentSchema = insertStudentSchema.partial();
export const updateStudentStatusSchema = z.object({
  status: z.enum(['invited', 'applied', 'under_review', 'accepted', 'live', 'review_required', 'draft']),
});

export const updateStudentPermissionsSchema = z.object({
  canSendMessages: z.boolean(),
});

export const updateStudentAvailabilitySchema = z.object({
  availabilityStartDate: z.string().datetime().optional(),
  availabilityEndDate: z.string().datetime().optional(),
  availabilityConfirmedAt: z.string().datetime().optional(),
  availabilityExpired: z.boolean().optional(),
});
export const updateAssessmentLinkSchema = insertAssessmentLinkSchema.partial();
export const updateUniversitySchema = insertUniversitySchema.partial();
export const updateCourseSchema = insertCourseSchema.partial();
export const updateSkillsMasterSchema = insertSkillsMasterSchema.partial();
export const updateInterviewRequestSchema = insertInterviewRequestSchema.partial();

// Available Roles schemas
export const insertAvailableRoleSchema = createInsertSchema(availableRoles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const updateAvailableRoleSchema = insertAvailableRoleSchema.partial();

// Student registration and OTP login schemas
export const studentRegistrationSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10),
});

export const studentOTPLoginSchema = z.object({
  email: z.string().email(),
  otpCode: z.string().length(4),
});

// Legacy login schema (kept for compatibility)
export const studentLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const studentSignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

// Types
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type UpdateStudent = z.infer<typeof updateStudentSchema>;
export type UpdateStudentStatus = z.infer<typeof updateStudentStatusSchema>;
export type UpdateStudentPermissions = z.infer<typeof updateStudentPermissionsSchema>;
export type UpdateStudentAvailability = z.infer<typeof updateStudentAvailabilitySchema>;
export type Student = typeof students.$inferSelect;
export type Admin = typeof admins.$inferSelect;
export type InsertAdmin = z.infer<typeof insertAdminSchema>;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type AssessmentLink = typeof assessmentLinks.$inferSelect;
export type InsertAssessmentLink = z.infer<typeof insertAssessmentLinkSchema>;
export type UpdateAssessmentLink = z.infer<typeof updateAssessmentLinkSchema>;
export type University = typeof universities.$inferSelect;
export type InsertUniversity = z.infer<typeof insertUniversitySchema>;
export type UpdateUniversity = z.infer<typeof updateUniversitySchema>;
export type Course = typeof courses.$inferSelect;
export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type UpdateCourse = z.infer<typeof updateCourseSchema>;
export type SkillsMaster = typeof skillsMaster.$inferSelect;
export type InsertSkillsMaster = z.infer<typeof insertSkillsMasterSchema>;
export type UpdateSkillsMaster = z.infer<typeof updateSkillsMasterSchema>;
export type InterviewRequest = typeof interviewRequests.$inferSelect;
export type InsertInterviewRequest = z.infer<typeof insertInterviewRequestSchema>;
export type UpdateInterviewRequest = z.infer<typeof updateInterviewRequestSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type StudentOTP = typeof studentOTPs.$inferSelect;
export type InsertStudentOTP = z.infer<typeof insertStudentOTPSchema>;
export type StudentRegistration = z.infer<typeof studentRegistrationSchema>;
export type StudentOTPLogin = z.infer<typeof studentOTPLoginSchema>;
export type StudentLogin = z.infer<typeof studentLoginSchema>;
export type StudentSignup = z.infer<typeof studentSignupSchema>;
export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;
export type AvailableRole = typeof availableRoles.$inferSelect;
export type InsertAvailableRole = z.infer<typeof insertAvailableRoleSchema>;
export type UpdateAvailableRole = z.infer<typeof updateAvailableRoleSchema>;
