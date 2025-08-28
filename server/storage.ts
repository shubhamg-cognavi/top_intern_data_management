import { 
  students, 
  admins,
  notifications,
  assessmentLinks,
  type Student, 
  type Admin,
  type Notification,
  type AssessmentLink,
  type InsertStudent, 
  type InsertAdmin,
  type InsertNotification,
  type InsertAssessmentLink,
  type UpdateStudent,
  type UpdateStudentStatus,
  type UpdateAssessmentLink
} from "@shared/schema";
import { db } from "./db";
import { eq, ilike, and, or, desc } from "drizzle-orm";

export interface IStorage {
  // Student operations
  getStudent(id: string): Promise<Student | undefined>;
  getStudentByEmail(email: string): Promise<Student | undefined>;
  createStudent(student: InsertStudent): Promise<Student>;
  updateStudent(id: string, student: UpdateStudent): Promise<Student | undefined>;
  updateStudentStatus(id: string, status: UpdateStudentStatus): Promise<Student | undefined>;
  getAllStudents(): Promise<Student[]>;
  searchStudents(query: string): Promise<Student[]>;
  getStudentsByStatus(status: string): Promise<Student[]>;
  
  // Admin operations
  getAdmin(id: string): Promise<Admin | undefined>;
  getAdminByEmail(email: string): Promise<Admin | undefined>;
  createAdmin(admin: InsertAdmin): Promise<Admin>;
  
  // Notification operations
  createNotification(notification: InsertNotification): Promise<Notification>;
  getStudentNotifications(studentId: string): Promise<Notification[]>;
  markNotificationAsRead(notificationId: string): Promise<Notification | undefined>;
  
  // Assessment Link operations
  createAssessmentLink(link: InsertAssessmentLink): Promise<AssessmentLink>;
  getAssessmentLinks(): Promise<AssessmentLink[]>;
  getActiveAssessmentLinks(): Promise<AssessmentLink[]>;
  updateAssessmentLink(id: string, link: UpdateAssessmentLink): Promise<AssessmentLink | undefined>;
  deleteAssessmentLink(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Student operations
  async getStudent(id: string): Promise<Student | undefined> {
    const [student] = await db.select().from(students).where(eq(students.id, id));
    return student || undefined;
  }

  async getStudentByEmail(email: string): Promise<Student | undefined> {
    const [student] = await db.select().from(students).where(eq(students.email, email));
    return student || undefined;
  }

  async createStudent(insertStudent: InsertStudent): Promise<Student> {
    const [student] = await db
      .insert(students)
      .values({
        ...insertStudent,
        status: 'applied'
      } as any)
      .returning();
    
    // Update appliedAt separately since it's not in the insert schema
    const [updatedStudent] = await db
      .update(students)
      .set({ appliedAt: new Date() })
      .where(eq(students.id, student.id))
      .returning();
    
    return updatedStudent;
  }

  async updateStudent(id: string, updateStudent: UpdateStudent): Promise<Student | undefined> {
    const [student] = await db
      .update(students)
      .set({ ...updateStudent, updatedAt: new Date() } as any)
      .where(eq(students.id, id))
      .returning();
    return student || undefined;
  }

  async updateStudentStatus(id: string, statusUpdate: UpdateStudentStatus): Promise<Student | undefined> {
    const [student] = await db
      .update(students)
      .set({ ...statusUpdate, updatedAt: new Date() })
      .where(eq(students.id, id))
      .returning();
    return student || undefined;
  }

  async getAllStudents(): Promise<Student[]> {
    return await db.select().from(students).orderBy(desc(students.appliedAt));
  }

  async searchStudents(query: string): Promise<Student[]> {
    return await db
      .select()
      .from(students)
      .where(
        or(
          ilike(students.name, `%${query}%`),
          ilike(students.email, `%${query}%`),
          ilike(students.university, `%${query}%`)
        )
      )
      .orderBy(desc(students.appliedAt));
  }

  async getStudentsByStatus(status: string): Promise<Student[]> {
    return await db
      .select()
      .from(students)
      .where(eq(students.status, status))
      .orderBy(desc(students.appliedAt));
  }

  // Admin operations
  async getAdmin(id: string): Promise<Admin | undefined> {
    const [admin] = await db.select().from(admins).where(eq(admins.id, id));
    return admin || undefined;
  }

  async getAdminByEmail(email: string): Promise<Admin | undefined> {
    const [admin] = await db.select().from(admins).where(eq(admins.email, email));
    return admin || undefined;
  }

  async createAdmin(insertAdmin: InsertAdmin): Promise<Admin> {
    const [admin] = await db
      .insert(admins)
      .values(insertAdmin)
      .returning();
    return admin;
  }

  // Notification operations
  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const [notification] = await db
      .insert(notifications)
      .values(insertNotification)
      .returning();
    return notification;
  }

  async getStudentNotifications(studentId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.studentId, studentId))
      .orderBy(desc(notifications.createdAt));
  }

  async markNotificationAsRead(notificationId: string): Promise<Notification | undefined> {
    const [notification] = await db
      .update(notifications)
      .set({ read: true })
      .where(eq(notifications.id, notificationId))
      .returning();
    return notification || undefined;
  }

  // Assessment Link operations
  async createAssessmentLink(insertLink: InsertAssessmentLink): Promise<AssessmentLink> {
    const [link] = await db
      .insert(assessmentLinks)
      .values(insertLink)
      .returning();
    return link;
  }

  async getAssessmentLinks(): Promise<AssessmentLink[]> {
    return await db
      .select()
      .from(assessmentLinks)
      .orderBy(desc(assessmentLinks.createdAt));
  }

  async setStudentAssessmentUrls(studentId: string, data: {
    videoIntro?: string;
    psychometricResults?: string;
  }): Promise<Student | undefined> {
    const updateData: any = {};
    if (data.videoIntro !== undefined) updateData.videoIntro = data.videoIntro;
    if (data.psychometricResults !== undefined) updateData.psychometricResults = data.psychometricResults;
    
    const [student] = await db
      .update(students)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(students.id, studentId))
      .returning();
    return student || undefined;
  }

  async getActiveAssessmentLinks(): Promise<AssessmentLink[]> {
    return await db
      .select()
      .from(assessmentLinks)
      .where(eq(assessmentLinks.isActive, true))
      .orderBy(desc(assessmentLinks.createdAt));
  }

  async updateAssessmentLink(id: string, updateLink: UpdateAssessmentLink): Promise<AssessmentLink | undefined> {
    const [link] = await db
      .update(assessmentLinks)
      .set({ ...updateLink, updatedAt: new Date() })
      .where(eq(assessmentLinks.id, id))
      .returning();
    return link || undefined;
  }

  async deleteAssessmentLink(id: string): Promise<void> {
    await db.delete(assessmentLinks).where(eq(assessmentLinks.id, id));
  }
}

export const storage = new DatabaseStorage();
