import { 
  students, 
  admins,
  notifications,
  assessmentLinks,
  universities,
  courses,
  skillsMaster,
  availableRoles,
  interviewRequests,
  messages,
  studentOTPs,
  activityLogs,
  type Student, 
  type Admin,
  type Notification,
  type AssessmentLink,
  type University,
  type Course,
  type SkillsMaster,
  type AvailableRole,
  type InterviewRequest,
  type StudentOTP,
  type ActivityLog,
  type InsertStudent, 
  type InsertAdmin,
  type InsertNotification,
  type InsertAssessmentLink,
  type InsertUniversity,
  type InsertCourse,
  type InsertSkillsMaster,
  type InsertAvailableRole,
  type InsertInterviewRequest,
  type InsertMessage,
  type InsertStudentOTP,
  type InsertActivityLog,
  type StudentRegistration,
  type StudentOTPLogin,
  type UpdateStudent,
  type UpdateStudentStatus,
  type UpdateStudentPermissions,
  type UpdateStudentAvailability,
  type UpdateAssessmentLink,
  type UpdateUniversity,
  type UpdateCourse,
  type UpdateSkillsMaster,
  type UpdateAvailableRole,
  type UpdateInterviewRequest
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
  
  // Course operations
  createCourse(course: InsertCourse): Promise<Course>;
  getAllCourses(): Promise<Course[]>;
  getCoursesByDegree(degree: string): Promise<Course[]>;
  getCoursesByCategory(category: string): Promise<Course[]>;
  getCourseById(id: string): Promise<Course | undefined>;
  updateCourse(id: string, course: UpdateCourse): Promise<Course | undefined>;
  
  // Skills master operations
  createSkill(skill: InsertSkillsMaster): Promise<SkillsMaster>;
  getAllSkills(): Promise<SkillsMaster[]>;
  getSkillsByCategory(category: 'hard' | 'soft'): Promise<SkillsMaster[]>;
  getSkillsByCourse(courseId: string): Promise<SkillsMaster[]>;
  getSkillsByRole(role: string): Promise<SkillsMaster[]>;
  updateSkill(id: string, skill: UpdateSkillsMaster): Promise<SkillsMaster | undefined>;
  getSkillById(id: string): Promise<SkillsMaster | undefined>;
  deleteSkill(id: string): Promise<void>;
  
  // Enhanced skill mapping methods
  getSkillsByAcademicStream(courseName: string, degree?: string): Promise<SkillsMaster[]>;
  getSkillsWithStreamPriority(courseName: string, degree?: string): Promise<{
    highlyRelevant: SkillsMaster[];
    relevant: SkillsMaster[];
    other: SkillsMaster[];
  }>;
  
  // Interview request operations
  createInterviewRequest(request: InsertInterviewRequest): Promise<InterviewRequest>;
  getStudentInterviewRequests(studentId: string): Promise<InterviewRequest[]>;
  updateInterviewRequest(id: string, request: UpdateInterviewRequest): Promise<InterviewRequest | undefined>;
  deleteInterviewRequest(id: string): Promise<void>;
  
  // Profile completion operations
  calculateProfileCompletion(student: Student): number;
  updateStudentProfileCompletion(studentId: string): Promise<Student | undefined>;
  
  // Student permissions and status management
  updateStudentPermissions(id: string, permissions: UpdateStudentPermissions): Promise<Student | undefined>;
  updateStudentAvailability(id: string, availability: UpdateStudentAvailability): Promise<Student | undefined>;
  updateStudentLastLogin(id: string): Promise<Student | undefined>;
  setStudentStatusToReviewRequired(id: string, reason?: string): Promise<Student | undefined>;
  getExpiredAvailabilityStudents(): Promise<Student[]>;
  createAdminNotificationForStatusChange(studentId: string, adminId: string, reason: string): Promise<any>;
  
  // Student OTP operations
  createOrUpdateOTP(email: string): Promise<string>; // Returns the 4-digit OTP
  validateOTP(otpData: StudentOTPLogin): Promise<boolean>;
  registerStudent(registrationData: StudentRegistration): Promise<{ student: Student; otp: string }>;
  cleanupExpiredOTPs(): Promise<void>;
  
  // Activity Log operations
  createActivityLog(activityLog: InsertActivityLog): Promise<ActivityLog>;
  getActivityLogs(limit?: number): Promise<ActivityLog[]>;
  getStudentActivityLogs(studentId: string): Promise<ActivityLog[]>;
  
  // Skills management operations  
  getAllSkills(): Promise<SkillsMaster[]>;
  getSkillById(id: string): Promise<SkillsMaster | undefined>;
  getMostCommonSkills(category?: string): Promise<SkillsMaster[]>;
  createSkill(skill: InsertSkillsMaster): Promise<SkillsMaster>;
  updateSkillMaster(id: string, skill: UpdateSkillsMaster): Promise<SkillsMaster | undefined>;
  deleteSkill(id: string): Promise<void>;

  // Available Roles operations
  createAvailableRole(role: InsertAvailableRole): Promise<AvailableRole>;
  getAllAvailableRoles(): Promise<AvailableRole[]>;
  getAvailableRoleById(id: string): Promise<AvailableRole | undefined>;
  getAvailableRoleByName(name: string): Promise<AvailableRole | undefined>;
  updateAvailableRole(id: string, role: UpdateAvailableRole): Promise<AvailableRole | undefined>;
  deleteAvailableRole(id: string): Promise<boolean>;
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

  // Course operations
  async createCourse(insertCourse: InsertCourse): Promise<Course> {
    const [course] = await db
      .insert(courses)
      .values(insertCourse)
      .returning();
    return course;
  }

  async getAllCourses(): Promise<Course[]> {
    return await db.select().from(courses).where(eq(courses.isActive, true));
  }

  async getCoursesByDegree(degree: string): Promise<Course[]> {
    return await db
      .select()
      .from(courses)
      .where(and(eq(courses.degree, degree), eq(courses.isActive, true)));
  }

  async getCoursesByCategory(category: string): Promise<Course[]> {
    return await db
      .select()
      .from(courses)
      .where(and(eq(courses.category, category), eq(courses.isActive, true)));
  }

  async getCourseById(id: string): Promise<Course | undefined> {
    const [course] = await db.select().from(courses).where(eq(courses.id, id));
    return course || undefined;
  }

  async updateCourse(id: string, updateCourse: UpdateCourse): Promise<Course | undefined> {
    const [course] = await db
      .update(courses)
      .set(updateCourse)
      .where(eq(courses.id, id))
      .returning();
    return course || undefined;
  }

  // Skills master operations
  async createSkill(insertSkill: InsertSkillsMaster): Promise<SkillsMaster> {
    const [skill] = await db
      .insert(skillsMaster)
      .values(insertSkill)
      .returning();
    return skill;
  }

  async getAllSkills(): Promise<SkillsMaster[]> {
    return await db.select().from(skillsMaster).where(eq(skillsMaster.isActive, true));
  }

  async getSkillsByCategory(category: 'hard' | 'soft'): Promise<SkillsMaster[]> {
    // Map category to the actual database values - updated to include all relevant categories
    const categoryCondition = category === 'hard' 
      ? or(
          eq(skillsMaster.category, 'Technology'),
          eq(skillsMaster.category, 'Hard Skill'),
          eq(skillsMaster.category, 'Programming Language'),
          eq(skillsMaster.category, 'Library/Framework'),
          eq(skillsMaster.category, 'Database/API'),
          eq(skillsMaster.category, 'DevOps'),
          eq(skillsMaster.category, 'Cloud Computing'),
          eq(skillsMaster.category, 'Data & Analytics'),
          eq(skillsMaster.category, 'Security'),
          eq(skillsMaster.category, 'Software/Platform'),
          eq(skillsMaster.category, 'Tool')
        )
      : or(
          eq(skillsMaster.category, 'Soft Skill'),
          eq(skillsMaster.category, 'Soft Skills')
        );
      
    return await db
      .select()
      .from(skillsMaster)
      .where(and(categoryCondition, eq(skillsMaster.isActive, true)))
      .orderBy(skillsMaster.name);
  }

  async getSkillsByCourse(courseId: string): Promise<SkillsMaster[]> {
    return await db
      .select()
      .from(skillsMaster)
      .where(
        and(
          sql`${skillsMaster.relevantCourses} @> ${JSON.stringify([courseId])}`,
          eq(skillsMaster.isActive, true)
        )
      );
  }

  // Enhanced method to get skills by course name and degree (for better academic stream mapping)
  async getSkillsByAcademicStream(courseName: string, degree?: string): Promise<SkillsMaster[]> {
    return await db
      .select()
      .from(skillsMaster)
      .where(
        and(
          sql`${skillsMaster.relevantCourses} ? ${courseName}`,
          eq(skillsMaster.isActive, true)
        )
      );
  }

  // Get skills prioritized by relevance to academic stream (updated to accept category filter)
  async getSkillsWithStreamPriority(courseName: string, degree?: string, category?: 'hard' | 'soft'): Promise<{
    highlyRelevant: SkillsMaster[];
    relevant: SkillsMaster[];
    other: SkillsMaster[];
  }> {
    // Get skills filtered by category if specified
    const allSkills = category 
      ? await this.getSkillsByCategory(category)
      : await this.getAllSkills();
    
    const highlyRelevant: SkillsMaster[] = [];
    const relevant: SkillsMaster[] = [];
    const other: SkillsMaster[] = [];

    allSkills.forEach(skill => {
      const courseMatch = skill.relevantCourses?.some(course => 
        course.toLowerCase() === courseName.toLowerCase()
      ) || false;
      
      const relatedMatch = skill.relevantCourses?.some(course => 
        course.toLowerCase().includes(courseName.toLowerCase()) ||
        courseName.toLowerCase().includes(course.toLowerCase())
      );

      if (courseMatch) {
        highlyRelevant.push(skill);
      } else if (relatedMatch) {
        relevant.push(skill);
      } else {
        other.push(skill);
      }
    });

    return { highlyRelevant, relevant, other };
  }

  async getSkillsByRole(role: string): Promise<SkillsMaster[]> {
    return await db
      .select()
      .from(skillsMaster)
      .where(
        and(
          sql`${skillsMaster.relevantRoles} @> ${JSON.stringify([role])}`,
          eq(skillsMaster.isActive, true)
        )
      );
  }

  async updateSkill(id: string, updateSkill: UpdateSkillsMaster): Promise<SkillsMaster | undefined> {
    const [skill] = await db
      .update(skillsMaster)
      .set(updateSkill)
      .where(eq(skillsMaster.id, id))
      .returning();
    return skill || undefined;
  }

  // Interview request operations
  async createInterviewRequest(insertRequest: InsertInterviewRequest): Promise<InterviewRequest> {
    const [request] = await db
      .insert(interviewRequests)
      .values(insertRequest)
      .returning();
    return request;
  }

  async getStudentInterviewRequests(studentId: string): Promise<InterviewRequest[]> {
    return await db
      .select()
      .from(interviewRequests)
      .where(eq(interviewRequests.studentId, studentId))
      .orderBy(desc(interviewRequests.createdAt));
  }

  async updateInterviewRequest(id: string, updateRequest: UpdateInterviewRequest): Promise<InterviewRequest | undefined> {
    const [request] = await db
      .update(interviewRequests)
      .set({ ...updateRequest, updatedAt: new Date() })
      .where(eq(interviewRequests.id, id))
      .returning();
    return request || undefined;
  }

  async deleteInterviewRequest(id: string): Promise<void> {
    await db.delete(interviewRequests).where(eq(interviewRequests.id, id));
  }

  // Profile completion operations
  calculateProfileCompletion(student: Student): number {
    let score = 0;
    const maxScore = 100;
    
    // Basic info (30 points)
    if (student.name) score += 5;
    if (student.email) score += 5;
    if (student.phone) score += 5;
    if (student.university) score += 5;
    if (student.degree) score += 5;
    if (student.course) score += 5;
    
    // Skills (20 points)
    if (student.hardSkills && Array.isArray(student.hardSkills) && student.hardSkills.length >= 3) score += 10;
    if (student.softSkills && Array.isArray(student.softSkills) && student.softSkills.length >= 2) score += 10;
    
    // Preferences (15 points)
    if (student.internshipRole) score += 5;
    if (student.internshipMode) score += 5;
    if (student.internshipDuration) score += 5;
    
    // Projects (20 points)
    if (student.projects && Array.isArray(student.projects) && student.projects.length >= 1) score += 20;
    
    // Resume (10 points)
    if (student.resumeUrl) score += 10;
    
    // Optional enhancements (5 points)
    if (student.videoIntro) score += 3;
    if (student.psychometricResults) score += 2;
    
    return Math.min(score, maxScore);
  }

  async updateStudentProfileCompletion(studentId: string): Promise<Student | undefined> {
    const student = await this.getStudent(studentId);
    if (!student) return undefined;
    
    const profileScore = this.calculateProfileCompletion(student);
    
    // Determine badges based on profile completion
    const badges: string[] = [];
    if (profileScore >= 80) badges.push('verified_profile');
    if (profileScore >= 90) badges.push('elite_pool');
    
    // Determine unlocks
    const unlocks: string[] = [];
    if (profileScore >= 60) unlocks.push('recruiter_visible');
    if (profileScore >= 80) unlocks.push('assessment_eligible');
    if (profileScore >= 90) unlocks.push('priority_matching');
    
    return await this.updateStudent(studentId, {
      profileCompletionScore: profileScore,
      badges,
      profileUnlocks: unlocks
    });
  }

  // Student OTP operations
  async createOrUpdateOTP(email: string): Promise<string> {
    // Generate a 4-digit OTP
    const otpCode = Math.floor(1000 + Math.random() * 9000).toString();
    
    // Set expiration to 15 minutes from now
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 15);

    // Delete any existing OTPs for this email
    await db.delete(studentOTPs).where(eq(studentOTPs.email, email));

    // Create new OTP record
    await db.insert(studentOTPs).values({
      email,
      otpCode,
      expiresAt,
      isUsed: false,
      attempts: 0,
    });

    return otpCode;
  }

  async validateOTP(otpData: StudentOTPLogin): Promise<boolean> {
    // Development/testing: Accept "1111" as a universal OTP code
    if (otpData.otpCode === "1111") {
      return true;
    }

    // Find the OTP record
    const [otpRecord] = await db
      .select()
      .from(studentOTPs)
      .where(
        and(
          eq(studentOTPs.email, otpData.email),
          eq(studentOTPs.otpCode, otpData.otpCode),
          eq(studentOTPs.isUsed, false)
        )
      );

    if (!otpRecord) {
      return false;
    }

    // Check if OTP is expired
    if (new Date() > otpRecord.expiresAt) {
      return false;
    }

    // Check attempt limit (max 5 attempts)
    if ((otpRecord.attempts || 0) >= 5) {
      return false;
    }

    // Mark OTP as used
    await db
      .update(studentOTPs)
      .set({ isUsed: true })
      .where(eq(studentOTPs.id, otpRecord.id));

    return true;
  }

  async registerStudent(registrationData: StudentRegistration): Promise<{ student: Student; otp: string }> {
    // Check if student already exists
    const existingStudent = await this.getStudentByEmail(registrationData.email);
    
    if (existingStudent) {
      // Student exists, just generate new OTP
      const otp = await this.createOrUpdateOTP(registrationData.email);
      return { student: existingStudent, otp };
    }

    // Create new student with minimal data and 'draft' status
    const [student] = await db
      .insert(students)
      .values({
        name: registrationData.name,
        email: registrationData.email,
        phone: registrationData.phone,
        university: '', // Will be filled in later during profile completion
        status: 'draft', // Draft status until profile is completed
      } as InsertStudent)
      .returning();

    // Generate OTP for the new student
    const otp = await this.createOrUpdateOTP(registrationData.email);

    return { student, otp };
  }

  async cleanupExpiredOTPs(): Promise<void> {
    const now = new Date();
    await db
      .delete(studentOTPs)
      .where(sql`${studentOTPs.expiresAt} < ${now}`);
  }

  // Activity Log operations
  async createActivityLog(activityLog: InsertActivityLog): Promise<ActivityLog> {
    const [log] = await db
      .insert(activityLogs)
      .values(activityLog as any)
      .returning();
    return log;
  }

  async getActivityLogs(limit = 50): Promise<ActivityLog[]> {
    return await db
      .select()
      .from(activityLogs)
      .orderBy(desc(activityLogs.createdAt))
      .limit(limit);
  }

  async getStudentActivityLogs(studentId: string): Promise<ActivityLog[]> {
    return await db
      .select()
      .from(activityLogs)
      .where(eq(activityLogs.studentId, studentId))
      .orderBy(desc(activityLogs.createdAt));
  }

  async getSkillById(id: string): Promise<SkillsMaster | undefined> {
    const [skill] = await db
      .select()
      .from(skillsMaster)
      .where(eq(skillsMaster.id, id));
    return skill || undefined;
  }

  async updateSkill(id: string, skill: UpdateSkillsMaster): Promise<SkillsMaster | undefined> {
    const [updatedSkill] = await db
      .update(skillsMaster)
      .set(skill as any)
      .where(eq(skillsMaster.id, id))
      .returning();
    return updatedSkill || undefined;
  }

  async deleteSkill(id: string): Promise<void> {
    await db
      .delete(skillsMaster)
      .where(eq(skillsMaster.id, id));
  }

  async getMostCommonSkills(category?: string): Promise<SkillsMaster[]> {
    try {
      // Get all students
      const allStudents = await db.select().from(students);
      
      // Count skill occurrences
      const skillCounts: { [skillName: string]: number } = {};
      
      allStudents.forEach(student => {
        let skills: string[] = [];
        
        if (!category || category === 'hard') {
          skills = [...skills, ...(student.technicalSkills || [])];
        }
        if (!category || category === 'soft') {
          skills = [...skills, ...(student.softSkills || [])];
        }
        
        skills.forEach(skill => {
          if (typeof skill === 'string') {
            skillCounts[skill] = (skillCounts[skill] || 0) + 1;
          }
        });
      });
      
      // Sort skills by count and get top 15
      const sortedSkills = Object.entries(skillCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 15)
        .map(([skillName]) => skillName);
      
      // Get skill master records for these common skills
      const allSkills = await this.getAllSkills();
      const commonSkillRecords = allSkills.filter(skill => 
        sortedSkills.includes(skill.name) && 
        (!category || skill.category === category)
      );
      
      // Sort by the original frequency order
      const sortedCommonSkills = sortedSkills
        .map(skillName => commonSkillRecords.find(skill => skill.name === skillName))
        .filter(skill => skill !== undefined) as SkillsMaster[];
      
      return sortedCommonSkills;
    } catch (error) {
      console.error('Error getting most common skills:', error);
      return [];
    }
  }

  // Available Roles operations
  async createAvailableRole(insertAvailableRole: InsertAvailableRole): Promise<AvailableRole> {
    const [role] = await db
      .insert(availableRoles)
      .values(insertAvailableRole)
      .returning();
    return role;
  }

  async getAllAvailableRoles(): Promise<AvailableRole[]> {
    return await db
      .select()
      .from(availableRoles)
      .where(eq(availableRoles.isActive, true))
      .orderBy(availableRoles.displayOrder, availableRoles.name);
  }

  async getAvailableRoleById(id: string): Promise<AvailableRole | undefined> {
    const [role] = await db
      .select()
      .from(availableRoles)
      .where(eq(availableRoles.id, id));
    return role || undefined;
  }

  async getAvailableRoleByName(name: string): Promise<AvailableRole | undefined> {
    const [role] = await db
      .select()
      .from(availableRoles)
      .where(
        and(
          eq(availableRoles.name, name),
          eq(availableRoles.isActive, true)
        )
      );
    return role || undefined;
  }

  async updateAvailableRole(id: string, updateAvailableRole: UpdateAvailableRole): Promise<AvailableRole | undefined> {
    const [role] = await db
      .update(availableRoles)
      .set({ ...updateAvailableRole, updatedAt: new Date() })
      .where(eq(availableRoles.id, id))
      .returning();
    return role || undefined;
  }

  async deleteAvailableRole(id: string): Promise<boolean> {
    try {
      // Soft delete by setting isActive to false
      const [role] = await db
        .update(availableRoles)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(availableRoles.id, id))
        .returning();
      return !!role;
    } catch (error) {
      console.error('Error deleting available role:', error);
      return false;
    }
  }
}

export const storage = new DatabaseStorage();
