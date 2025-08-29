import { 
  students, 
  admins,
  notifications,
  assessmentLinks,
  universities,
  messages,
  type Student, 
  type Admin,
  type Notification,
  type AssessmentLink,
  type University,
  type InsertStudent, 
  type InsertAdmin,
  type InsertNotification,
  type InsertAssessmentLink,
  type InsertUniversity,
  type InsertMessage,
  type UpdateStudent,
  type UpdateStudentStatus,
  type UpdateStudentPermissions,
  type UpdateStudentAvailability,
  type UpdateAssessmentLink,
  type UpdateUniversity
} from "@shared/schema";
import { db } from "./db";
import { eq, ilike, and, or, desc, sql, isNotNull } from "drizzle-orm";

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
  getAllAdmins(): Promise<Admin[]>;
  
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
  
  // Message operations
  sendMessage(message: InsertMessage): Promise<any>;
  getConversationMessages(studentId: string, adminId: string): Promise<any[]>;
  markMessagesAsRead(studentId: string, adminId: string, readerId: string, senderType: 'admin' | 'student'): Promise<void>;
  getStudentConversations(studentId: string): Promise<any[]>;
  getAdminConversations(adminId: string): Promise<any[]>;
  
  // University operations
  createUniversity(university: InsertUniversity): Promise<University>;
  getAllUniversities(): Promise<University[]>;
  searchUniversities(query: string): Promise<University[]>;
  getUniversityByName(name: string): Promise<University | undefined>;
  updateUniversity(id: string, university: UpdateUniversity): Promise<University | undefined>;
  
  // Student permissions and status management
  updateStudentPermissions(id: string, permissions: UpdateStudentPermissions): Promise<Student | undefined>;
  updateStudentAvailability(id: string, availability: UpdateStudentAvailability): Promise<Student | undefined>;
  updateStudentLastLogin(id: string): Promise<Student | undefined>;
  setStudentStatusToReviewRequired(id: string, reason?: string): Promise<Student | undefined>;
  getExpiredAvailabilityStudents(): Promise<Student[]>;
  createAdminNotificationForStatusChange(studentId: string, adminId: string, reason: string): Promise<any>;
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

  async getAllAdmins(): Promise<Admin[]> {
    return await db.select().from(admins);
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

  // Message operations
  async sendMessage(insertMessage: InsertMessage): Promise<any> {
    const [message] = await db
      .insert(messages)
      .values(insertMessage)
      .returning();
    return message;
  }

  async getConversationMessages(studentId: string, adminId: string): Promise<any[]> {
    return await db
      .select()
      .from(messages)
      .where(
        and(
          eq(messages.studentId, studentId),
          eq(messages.adminId, adminId)
        )
      )
      .orderBy(messages.createdAt);
  }

  async markMessagesAsRead(studentId: string, adminId: string, readerId: string, senderType: 'admin' | 'student'): Promise<void> {
    // Mark all messages in the conversation as read where the reader is not the sender
    await db
      .update(messages)
      .set({ isRead: true })
      .where(
        and(
          eq(messages.studentId, studentId),
          eq(messages.adminId, adminId),
          eq(messages.isRead, false),
          // Only mark messages as read where the reader is not the sender
          or(
            and(
              eq(messages.senderType, 'admin'),
              eq(messages.senderType, senderType === 'student' ? 'admin' : 'student')
            ),
            and(
              eq(messages.senderType, 'student'),
              eq(messages.senderType, senderType === 'student' ? 'admin' : 'student')
            )
          )
        )
      );
  }

  async getStudentConversations(studentId: string): Promise<any[]> {
    // Get all conversations for a student with the latest message
    const conversations = await db
      .select({
        adminId: messages.adminId,
        lastMessage: messages.content,
        lastMessageTime: messages.createdAt,
        hasUnread: messages.isRead,
        senderType: messages.senderType,
      })
      .from(messages)
      .where(eq(messages.studentId, studentId))
      .orderBy(desc(messages.createdAt));
    
    // Group by adminId to get unique conversations with latest message
    const uniqueConversations = [];
    const seenAdmins = new Set();
    
    for (const conv of conversations) {
      if (!seenAdmins.has(conv.adminId)) {
        seenAdmins.add(conv.adminId);
        uniqueConversations.push(conv);
      }
    }
    
    return uniqueConversations;
  }

  async getAdminConversations(adminId: string): Promise<any[]> {
    // Get all conversations for an admin with the latest message
    const conversations = await db
      .select({
        studentId: messages.studentId,
        lastMessage: messages.content,
        lastMessageTime: messages.createdAt,
        hasUnread: messages.isRead,
        senderType: messages.senderType,
      })
      .from(messages)
      .where(eq(messages.adminId, adminId))
      .orderBy(desc(messages.createdAt));
    
    // Group by studentId to get unique conversations with latest message
    const uniqueConversations = [];
    const seenStudents = new Set();
    
    for (const conv of conversations) {
      if (!seenStudents.has(conv.studentId)) {
        seenStudents.add(conv.studentId);
        uniqueConversations.push(conv);
      }
    }
    
    return uniqueConversations;
  }

  // University operations
  async createUniversity(insertUniversity: InsertUniversity): Promise<University> {
    const [university] = await db
      .insert(universities)
      .values(insertUniversity)
      .returning();
    return university;
  }

  async getAllUniversities(): Promise<University[]> {
    return await db
      .select()
      .from(universities)
      .where(eq(universities.isActive, true))
      .orderBy(universities.priority, universities.name);
  }

  async searchUniversities(query: string): Promise<University[]> {
    return await db
      .select()
      .from(universities)
      .where(
        and(
          eq(universities.isActive, true),
          or(
            ilike(universities.name, `%${query}%`),
            ilike(universities.shortName, `%${query}%`),
            ilike(universities.location, `%${query}%`)
          )
        )
      )
      .orderBy(universities.priority, universities.name);
  }

  async getUniversityByName(name: string): Promise<University | undefined> {
    const [university] = await db
      .select()
      .from(universities)
      .where(
        and(
          eq(universities.isActive, true),
          eq(universities.name, name)
        )
      );
    return university || undefined;
  }

  async updateUniversity(id: string, updateUniversity: UpdateUniversity): Promise<University | undefined> {
    const [university] = await db
      .update(universities)
      .set({ ...updateUniversity, updatedAt: new Date() })
      .where(eq(universities.id, id))
      .returning();
    return university || undefined;
  }

  // Student permissions and status management
  async updateStudentPermissions(id: string, permissions: UpdateStudentPermissions): Promise<Student | undefined> {
    const [updatedStudent] = await db
      .update(students)
      .set({
        ...permissions,
        updatedAt: new Date(),
      })
      .where(eq(students.id, id))
      .returning();
    return updatedStudent;
  }

  async updateStudentLastLogin(id: string): Promise<Student | undefined> {
    const [updatedStudent] = await db
      .update(students)
      .set({
        lastLoginAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(students.id, id))
      .returning();
    return updatedStudent;
  }

  async updateStudentAvailability(id: string, availability: UpdateStudentAvailability): Promise<Student | undefined> {
    const updateData: any = {
      ...availability,
      updatedAt: new Date(),
    };
    
    // Convert string dates to Date objects if provided
    if (availability.availabilityStartDate) {
      updateData.availabilityStartDate = new Date(availability.availabilityStartDate);
    }
    if (availability.availabilityEndDate) {
      updateData.availabilityEndDate = new Date(availability.availabilityEndDate);
    }
    if (availability.availabilityConfirmedAt) {
      updateData.availabilityConfirmedAt = new Date(availability.availabilityConfirmedAt);
    }
    
    const [updatedStudent] = await db
      .update(students)
      .set(updateData)
      .where(eq(students.id, id))
      .returning();
    return updatedStudent;
  }

  async setStudentStatusToReviewRequired(id: string, reason?: string): Promise<Student | undefined> {
    const [updatedStudent] = await db
      .update(students)
      .set({
        status: 'review_required',
        updatedAt: new Date(),
      })
      .where(eq(students.id, id))
      .returning();
    return updatedStudent;
  }

  async getExpiredAvailabilityStudents(): Promise<Student[]> {
    const now = new Date();
    return await db
      .select()
      .from(students)
      .where(
        and(
          eq(students.availabilityExpired, false),
          sql`${students.availabilityEndDate} < ${now}`,
          isNotNull(students.availabilityEndDate)
        )
      );
  }

  async createAdminNotificationForStatusChange(studentId: string, adminId: string, reason: string): Promise<any> {
    // Get student info
    const student = await this.getStudent(studentId);
    if (!student) return null;
    
    // Create notification for admin
    const [notification] = await db
      .insert(notifications)
      .values({
        studentId,
        adminId,
        title: `Student Profile Updated - Review Required`,
        message: `${student.name || student.email} has updated their profile. Reason: ${reason}. Please review their information.`,
        read: false,
      })
      .returning();
    return notification;
  }
}

export const storage = new DatabaseStorage();
