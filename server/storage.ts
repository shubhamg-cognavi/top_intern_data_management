import { 
  students, 
  admins,
  type Student, 
  type Admin,
  type InsertStudent, 
  type InsertAdmin,
  type UpdateStudent,
  type UpdateStudentStatus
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
        appliedAt: new Date(),
        status: 'applied'
      })
      .returning();
    return student;
  }

  async updateStudent(id: string, updateStudent: UpdateStudent): Promise<Student | undefined> {
    const [student] = await db
      .update(students)
      .set({ ...updateStudent, updatedAt: new Date() })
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
}

export const storage = new DatabaseStorage();
