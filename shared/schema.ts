import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Students table with comprehensive profile data
export const students = pgTable("students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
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
  status: text("status").notNull().default("invited"), // 'invited', 'applied', 'under_review', 'accepted', 'live'
  appliedAt: timestamp("applied_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Admins table for authentication
export const admins = pgTable("admins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertStudentSchema = createInsertSchema(students).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAdminSchema = createInsertSchema(admins).omit({
  id: true,
  createdAt: true,
});

// Update schemas
export const updateStudentSchema = insertStudentSchema.partial();
export const updateStudentStatusSchema = z.object({
  status: z.enum(['invited', 'applied', 'under_review', 'accepted', 'live']),
});

// Types
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type UpdateStudent = z.infer<typeof updateStudentSchema>;
export type UpdateStudentStatus = z.infer<typeof updateStudentStatusSchema>;
export type Student = typeof students.$inferSelect;
export type Admin = typeof admins.$inferSelect;
export type InsertAdmin = z.infer<typeof insertAdminSchema>;
