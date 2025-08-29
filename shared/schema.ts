import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Students table with comprehensive profile data
export const students = pgTable("students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password"), // For student authentication - optional for existing students
  phone: text("phone").notNull(),
  university: text("university").notNull(),
  course: text("course"),
  year: text("year"),
  
  // Skills arrays
  technicalSkills: jsonb("technical_skills").$type<string[]>().default([]),
  softSkills: jsonb("soft_skills").$type<string[]>().default([]),
  
  // Availability and preferences
  startDate: text("start_date"), // 'immediate', 'within_month', 'specific'
  specificStartDate: text("specific_start_date"),
  duration: text("duration"), // '1_month', 'up_to_6_months', 'longer'
  preferredRoles: jsonb("preferred_roles").$type<string[]>().default([]),
  
  // Portfolio items
  videoIntro: text("video_intro"),
  psychometricResults: text("psychometric_results"),
  projects: jsonb("projects").$type<Array<{
    title: string;
    description: string;
    link?: string;
  }>>().default([]),
  
  // Resume
  resumeUrl: text("resume_url"),
  resumeFileName: text("resume_file_name"),
  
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

// Relations
export const studentsRelations = relations(students, ({ many }) => ({
  notifications: many(notifications),
}));

export const adminsRelations = relations(admins, ({ many }) => ({
  notifications: many(notifications),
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

// Insert schemas
export const insertStudentSchema = createInsertSchema(students).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastLoginAt: true,
});

export const insertAdminSchema = createInsertSchema(admins).omit({
  id: true,
  createdAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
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

// Student login schema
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
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type StudentLogin = z.infer<typeof studentLoginSchema>;
export type StudentSignup = z.infer<typeof studentSignupSchema>;
