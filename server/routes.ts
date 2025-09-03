import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertStudentSchema, 
  updateStudentStatusSchema, 
  studentLoginSchema,
  studentSignupSchema,
  studentRegistrationSchema,
  studentOTPLoginSchema,
  insertUniversitySchema,
  insertCourseSchema,
  insertSkillsMasterSchema,
  insertActivityLogSchema,
  updateSkillsMasterSchema,
  insertAvailableRoleSchema,
  updateAvailableRoleSchema
} from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "path";
import fs from "fs";
import { parse } from "csv-parse/sync";
import { EmailService } from "./emailService";

const JWT_SECRET = process.env.JWT_SECRET || "cognavi-secret-key";

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
});

// Configure multer for CSV uploads
const csvUpload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit for CSV files
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  },
});

// Configure multer for image uploads
const imageUpload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit for images
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// Middleware to verify admin JWT token
const verifyToken = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.admin = decoded;
    next();
  } catch (error) {
    res.status(400).json({ message: 'Invalid token.' });
  }
};

// Middleware to verify student JWT token
const verifyStudentToken = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'Access denied. Please log in.' });
  }

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'student') {
      return res.status(403).json({ message: 'Access denied. Invalid account type.' });
    }
    req.student = decoded;
    next();
  } catch (error) {
    res.status(400).json({ message: 'Invalid token.' });
  }
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Student authentication routes
  
  // New secure student registration with mandatory email verification
  app.post('/api/student/register', async (req, res) => {
    try {
      const validatedData = studentRegistrationSchema.parse(req.body);
      
      // Check if student already exists
      const existingStudent = await storage.getStudentByEmail(validatedData.email);
      if (existingStudent) {
        return res.status(409).json({ 
          message: 'An account with this email already exists. Please use the login form or reset your code if you forgot it.' 
        });
      }

      // Create unverified student account (no OTP generated yet)
      const student = await storage.createUnverifiedStudent(validatedData);

      // Send verification email
      let emailSent = false;
      try {
        await EmailService.sendVerificationEmail({
          email: student.email,
          name: student.name,
          verificationToken: student.emailVerificationToken!
        });
        emailSent = true;
      } catch (emailError) {
        console.error('Failed to send verification email:', emailError);
      }

      // Log activity
      await storage.createActivityLog({
        studentId: student.id,
        activityType: 'student_signup',
        description: `New student registered (unverified): ${student.name} (${student.email})`,
        metadata: { email: student.email, name: student.name, phone: student.phone, emailSent },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });

      res.status(201).json({
        message: 'Registration successful! Please check your email to verify your account.',
        student: {
          id: student.id,
          email: student.email,
          name: student.name,
          status: student.status,
          emailVerified: student.emailVerified
        },
        requiresVerification: true,
        emailSent
      });
    } catch (error: any) {
      console.error('Student registration error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Validation error', errors: error.errors });
      }
      res.status(500).json({ message: 'Registration failed. Please try again.' });
    }
  });

  // OTP-based student login
  app.post('/api/student/otp-login', async (req, res) => {
    try {
      const validatedData = studentOTPLoginSchema.parse(req.body);
      
      // First check if student exists by email
      const student = await storage.getStudentByEmail(validatedData.email);
      if (!student) {
        return res.status(404).json({ message: 'No account found with this email. Please check your email or register first.' });
      }

      // Now validate OTP for existing student
      const isValidOTP = await storage.validateOTP(validatedData);
      
      if (!isValidOTP) {
        return res.status(401).json({ message: 'The code you entered is incorrect. Please double-check and try again.' });
      }

      // Check if email verification is required for this student
      if (!student.emailVerified) {
        return res.status(403).json({ 
          message: 'Email verification required. Please check your email and click the verification link.',
          requiresVerification: true,
          student: {
            id: student.id,
            email: student.email,
            emailVerified: false
          }
        });
      }

      // Update last login
      await storage.updateStudentLastLogin(student.id);

      // Log activity
      await storage.createActivityLog({
        studentId: student.id,
        activityType: 'student_login',
        description: `Student ${student.name} logged in`,
        metadata: { email: student.email, loginMethod: 'otp' },
        ipAddress: req.ip || '',
        userAgent: req.get('User-Agent') || ''
      });

      // Generate JWT token
      const token = jwt.sign(
        { 
          id: student.id, 
          email: student.email, 
          type: 'student' 
        },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      res.status(200).json({
        message: 'Login successful',
        token,
        student
      });
    } catch (error: any) {
      console.error('Student OTP login error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Validation error', errors: error.errors });
      }
      res.status(500).json({ message: 'Login failed. Please try again.' });
    }
  });

  // Resend OTP code
  app.post('/api/student/resend-otp', async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email || typeof email !== 'string') {
        return res.status(400).json({ message: 'Valid email address is required' });
      }

      // Check if student exists
      const student = await storage.getStudentByEmail(email);
      if (!student) {
        return res.status(404).json({ message: 'No account found with this email. Please check your email or register first.' });
      }

      // Generate new OTP
      const otp = await storage.generateNewOTP(email);

      // Try to send email - this is now the primary method for security
      try {
        await EmailService.sendNewLoginCode(student.email, student.name || 'Student', otp);
        
        res.status(200).json({
          message: 'New login code sent to your email address. Please check your email.',
          emailSent: true
        });
      } catch (emailError) {
        console.error('Failed to send email:', emailError);
        
        // Email failed - this is a security risk but better than no access
        res.status(500).json({
          message: 'Failed to send email. Please contact support or try again later.',
          emailSent: false
        });
      }
    } catch (error: any) {
      console.error('Resend OTP error:', error);
      res.status(500).json({ message: 'Failed to send code. Please try again.' });
    }
  });
  
  // Legacy password-based student signup (kept for compatibility)
  app.post("/api/student/signup", async (req, res) => {
    try {
      const validatedData = studentSignupSchema.parse(req.body);
      
      // Check if student already exists
      const existingStudent = await storage.getStudentByEmail(validatedData.email);
      if (existingStudent && existingStudent.password) {
        return res.status(409).json({ message: "Account already exists. Please log in." });
      }

      const hashedPassword = await bcrypt.hash(validatedData.password, 10);
      
      if (existingStudent) {
        // Update existing student with password
        const updatedStudent = await storage.updateStudent(existingStudent.id, { 
          password: hashedPassword 
        });
        
        const token = jwt.sign({
          id: updatedStudent!.id,
          email: updatedStudent!.email,
          type: 'student'
        }, JWT_SECRET, { expiresIn: '30d' });
        
        res.json({
          token,
          student: {
            id: updatedStudent!.id,
            email: updatedStudent!.email,
            name: updatedStudent!.name,
          }
        });
      } else {
        // Create new student with just email and password
        const newStudent = await storage.createStudent({
          name: '',
          email: validatedData.email,
          password: hashedPassword,
          phone: '',
          university: '',
          status: 'invited',
          projects: [],
          technicalSkills: [],
          softSkills: [],
          preferredRoles: []
        });
        
        const token = jwt.sign({
          id: newStudent.id,
          email: newStudent.email,
          type: 'student'
        }, JWT_SECRET, { expiresIn: '30d' });
        
        res.json({
          token,
          student: {
            id: newStudent.id,
            email: newStudent.email,
            name: newStudent.name,
          }
        });
      }
    } catch (error) {
      console.error('Error during student signup:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Student login
  app.post("/api/student/login", async (req, res) => {
    try {
      const validatedData = studentLoginSchema.parse(req.body);
      
      const student = await storage.getStudentByEmail(validatedData.email);
      if (!student || !student.password) {
        return res.status(401).json({ message: "Invalid credentials or account not set up" });
      }

      const isValidPassword = await bcrypt.compare(validatedData.password, student.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Update last login time
      await storage.updateStudentLastLogin(student.id);

      const token = jwt.sign({
        id: student.id,
        email: student.email,
        type: 'student'
      }, JWT_SECRET, { expiresIn: '30d' });
      
      res.json({
        token,
        student: {
          id: student.id,
          email: student.email,
          name: student.name,
        }
      });
    } catch (error) {
      console.error('Error during student login:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Get student profile (student only)
  app.get("/api/student/profile", verifyStudentToken, async (req: any, res) => {
    try {
      const student = await storage.getStudent(req.student.id);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      res.json(student);
    } catch (error) {
      console.error('Error fetching student profile:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get student ranking and stats
  app.get("/api/student/ranking", verifyStudentToken, async (req: any, res) => {
    try {
      const student = await storage.getStudent(req.student.id);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      // Application statistics are hardcoded per requirements

      // Generate demo data for students (in production, this would come from actual ranking calculations)
      const mockStudentData = {
        overallRank: student.overallRank || Math.floor(Math.random() * 5090) + 1,
        isQualified: student.isQualified ?? (Math.random() > 0.95), // 5% qualified rate for demo
        qualificationScore: student.qualificationScore || Math.floor(Math.random() * 100),
        positionRankings: student.positionRankings?.length > 0 ? student.positionRankings : [
          { position: 'Software Development', rank: Math.floor(Math.random() * 200) + 1, isTopHundred: Math.random() > 0.8 },
          { position: 'UI/UX Design', rank: Math.floor(Math.random() * 150) + 1, isTopHundred: Math.random() > 0.7 },
          { position: 'Data Analytics', rank: Math.floor(Math.random() * 180) + 1, isTopHundred: Math.random() > 0.85 }
        ],
        improvementAreas: student.improvementAreas?.length > 0 ? student.improvementAreas : [
          {
            area: 'Technical Portfolio',
            category: 'portfolio',
            description: 'Add more diverse projects showcasing different technologies and problem-solving skills.',
            priority: 'high'
          },
          {
            area: 'Assessment Completion',
            category: 'assessment', 
            description: 'Complete both video resume and psychometric assessments to improve your profile score.',
            priority: 'high'
          },
          {
            area: 'Advanced Programming Skills',
            category: 'technical_skills',
            description: 'Demonstrate proficiency in advanced frameworks and system design concepts.',
            priority: 'medium'
          },
          {
            area: 'Leadership Experience',
            category: 'soft_skills',
            description: 'Showcase leadership roles in projects, organizations, or volunteer work.',
            priority: 'medium'
          }
        ]
      };

      const rankingData = {
        student: {
          id: student.id,
          name: student.name,
          overallRank: mockStudentData.overallRank,
          isQualified: mockStudentData.isQualified,
          qualificationScore: mockStudentData.qualificationScore,
          positionRankings: mockStudentData.positionRankings,
          improvementAreas: mockStudentData.isQualified ? [] : mockStudentData.improvementAreas
        },
        globalStats: {
          totalApplications: 5090, // From user requirements
          qualifiedStudents: 250, // From user requirements
          totalPositions: 10, // From user requirements
          qualificationRate: (250 / 5090 * 100).toFixed(1)
        },
        positions: [
          'Software Development',
          'Data Analytics', 
          'UI/UX Design',
          'Digital Marketing',
          'Product Management',
          'Business Development',
          'Content Writing',
          'Graphic Design',
          'HR & Operations',
          'Sales & Marketing'
        ]
      };

      res.json(rankingData);
    } catch (error) {
      console.error('Error fetching student ranking:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get student notifications (student only)
  app.get("/api/student/notifications", verifyStudentToken, async (req: any, res) => {
    try {
      const notifications = await storage.getStudentNotifications(req.student.id);
      res.json(notifications);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Mark notification as read (student only)
  app.patch("/api/student/notifications/:id/read", verifyStudentToken, async (req: any, res) => {
    try {
      const notification = await storage.markNotificationAsRead(req.params.id);
      if (!notification) {
        return res.status(404).json({ message: "Notification not found" });
      }
      res.json(notification);
    } catch (error) {
      console.error('Error marking notification as read:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Student routes
  
  // Create temporary student profile after step 1
  app.post("/api/student/create-temp-profile", async (req, res) => {
    try {
      const { name, email, phone, university, degree, course } = req.body;
      // Validation
      if (!name || !email || !phone || !university) {
        return res.status(400).json({ message: "Name, email, phone and university are required" });
      }
      // Generate 4-digit code
      const tempPassword = Math.floor(1000 + Math.random() * 9000).toString();

      // Check if student already exists with this email
      const existingStudent = await storage.getStudentByEmail(email);
      
      if (existingStudent) {
        // Security protection: Don't allow profile overwrites
        // This prevents users from hijacking each other's temporary profiles
        return res.status(409).json({ 
          message: "A profile already exists with this email address. Please use a different email or contact support if this is your email.",
          code: "EMAIL_ALREADY_EXISTS"
        });
      }
      
      // Generate email verification token
      const verificationToken = EmailService.generateVerificationToken();
      const verificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      
      // Create new temporary student profile with basic info (unverified)
      const studentData = {
          name,
          email,
          phone,
          university,
          degree: degree || "",
          course: course || "",
          password: tempPassword, // Store 4-digit code in password field
          emailVerified: false,
          emailVerificationToken: verificationToken,
          emailVerificationExpiry: verificationExpiry,
          hardSkills: [],
          softSkills: [],
          projects: [],
          preferredRoles: [],
          badges: [],
          profileUnlocks: [],
          profileCompletionScore: 10, // Reduced until email verified
          isQualified: false,
          qualificationScore: 0,
          year: new Date().getFullYear().toString(),
          startDate: "",
          duration: "",
          internshipMode: "",
          stipendExpectation: 0,
          status: 'draft', // Profile starts as draft until verified
        };
      const student = await storage.createStudent(studentData);
      
      // Send verification email
      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const emailSent = await EmailService.sendVerificationEmail({
        email: student.email,
        name: student.name,
        verificationToken,
        baseUrl
      });
      
      if (!emailSent) {
        console.error('Failed to send verification email to:', email);
        // Still return success but log the error
      }

      // Log the temporary profile creation activity
      setTimeout(async () => {
        try {
          await storage.createActivityLog({
            studentId: student.id,
            activityType: 'temp_profile_created',
            description: `${student.name} created temporary profile`,
            metadata: { step: 'personal_details_completed' },
            ipAddress: req.ip || '',
            userAgent: req.get('User-Agent') || ''
          });
        } catch (error) {
          console.error('Error creating activity log:', error);
        }
      }, 100);

      res.json({
        message: "Temporary profile created successfully. Please check your email to verify your account.",
        studentId: student.id,
        tempPassword,
        emailSent,
        requiresVerification: true,
        student: {
          id: student.id,
          name: student.name,
          email: student.email,
          emailVerified: student.emailVerified,
          profileCompletionScore: student.profileCompletionScore
        }
      });

    } catch (error) {
      console.error('Error creating temporary profile:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Email verification endpoint
  app.get("/api/verify-email", async (req, res) => {
    try {
      const { token, email } = req.query;
      
      if (!token || !email) {
        return res.status(400).json({ 
          message: "Verification token and email are required" 
        });
      }
      
      // Find student by email and token
      const student = await storage.getStudentByEmail(email as string);
      
      if (!student) {
        return res.status(404).json({ 
          message: "Student not found" 
        });
      }
      
      if (student.emailVerified) {
        return res.status(400).json({ 
          message: "Email is already verified" 
        });
      }
      
      if (student.emailVerificationToken !== token) {
        return res.status(400).json({ 
          message: "Invalid verification token" 
        });
      }
      
      // Check if token is expired
      if (student.emailVerificationExpiry && new Date() > new Date(student.emailVerificationExpiry)) {
        return res.status(400).json({ 
          message: "Verification token has expired. Please request a new one." 
        });
      }
      
      // Generate login code now that email is verified
      const loginCode = Math.floor(1000 + Math.random() * 9000).toString();
      
      // Mark email as verified, update profile completion, and set login code
      await storage.updateStudent(student.id, {
        emailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpiry: null,
        password: loginCode, // Set the 4-digit login code
        profileCompletionScore: 20, // Increase completion score
        status: 'invited' // Move from draft to invited status
      });
      
      // Send login code via email for security
      let codeEmailSent = false;
      try {
        await EmailService.sendNewLoginCode(student.email, student.name, loginCode);
        codeEmailSent = true;
      } catch (emailError) {
        console.error('Failed to send login code email:', emailError);
      }
      
      // Send welcome email
      try {
        await EmailService.sendWelcomeEmail(student.email, student.name);
      } catch (emailError) {
        console.error('Failed to send welcome email:', emailError);
      }
      
      // Log verification activity
      setTimeout(async () => {
        try {
          await storage.createActivityLog({
            studentId: student.id,
            activityType: 'email_verified',
            description: `${student.name} verified their email address and received login code`,
            metadata: { email: student.email, codeEmailSent },
            ipAddress: req.ip || '',
            userAgent: req.get('User-Agent') || ''
          });
        } catch (error) {
          console.error('Error creating activity log:', error);
        }
      }, 100);
      
      res.json({
        message: codeEmailSent 
          ? "Email verified successfully! Your 4-digit login code has been sent to your email address."
          : "Email verified successfully! Your login code is: " + loginCode,
        verified: true,
        codeEmailSent,
        loginCode: codeEmailSent ? undefined : loginCode, // Only show code if email failed
        student: {
          id: student.id,
          name: student.name,
          email: student.email,
          emailVerified: true,
          profileCompletionScore: 20
        }
      });
      
    } catch (error) {
      console.error('Error verifying email:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Resend verification email endpoint
  app.post("/api/resend-verification", async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }
      
      const student = await storage.getStudentByEmail(email);
      
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      
      if (student.emailVerified) {
        return res.status(400).json({ message: "Email is already verified" });
      }
      
      // Generate new verification token
      const verificationToken = EmailService.generateVerificationToken();
      const verificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      
      // Update student with new token
      await storage.updateStudent(student.id, {
        emailVerificationToken: verificationToken,
        emailVerificationExpiry: verificationExpiry
      });
      
      // Send verification email
      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const emailSent = await EmailService.sendVerificationEmail({
        email: student.email,
        name: student.name,
        verificationToken,
        baseUrl
      });
      
      if (!emailSent) {
        return res.status(500).json({ message: "Failed to send verification email" });
      }
      
      res.json({
        message: "Verification email sent successfully. Please check your inbox.",
        emailSent: true
      });
      
    } catch (error) {
      console.error('Error resending verification email:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });
  
  // Reset temporary access code
  app.post("/api/student/reset-access-code", async (req, res) => {
    try {
      const { studentId } = req.body;
      
      if (!studentId) {
        return res.status(400).json({ message: "Student ID is required" });
      }
      
      // Check if student exists
      const student = await storage.getStudent(studentId);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      
      // Generate new 4-digit access code
      const newTempPassword = Math.floor(1000 + Math.random() * 9000).toString();
      
      // Update student with new temporary password
      await storage.updateStudent(studentId, {
        password: newTempPassword
      });
      
      // Log activity
      await storage.createActivityLog({
        studentId: studentId,
        activityType: 'access_code_reset',
        description: `Access code reset for student: ${student.name} (${student.email})`,
        metadata: { email: student.email, name: student.name },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      res.json({
        message: "Access code reset successfully",
        newTempPassword: newTempPassword
      });
    } catch (error: any) {
      console.error('Reset access code error:', error);
      res.status(500).json({ message: 'Failed to reset access code. Please try again.' });
    }
  });
  
  // Submit student application (protected - students can only update their own profile)
  app.post("/api/students", verifyStudentToken, async (req: any, res) => {
    try {
      const studentData = req.body;
      
      // Convert stipendExpectation to number if it's a string
      if (studentData.stipendExpectation && typeof studentData.stipendExpectation === 'string') {
        const stipendNum = parseInt(studentData.stipendExpectation);
        studentData.stipendExpectation = isNaN(stipendNum) ? null : stipendNum;
      }
      
      // Make projects optional - ensure it's an array
      if (!studentData.projects) {
        studentData.projects = [];
      }
      
      const validatedData = insertStudentSchema.parse(studentData);

      // Resume is now handled separately via cloud storage upload
      // No local file handling needed

      // SECURITY: Get the authenticated student - they can only update their own profile
      const authenticatedStudent = await storage.getStudent(req.student.id);
      if (!authenticatedStudent) {
        return res.status(404).json({ message: "Student not found" });
      }
      
      // SECURITY: Verify the email in the form matches the authenticated student's email
      if (authenticatedStudent.email !== validatedData.email) {
        return res.status(403).json({ 
          message: "Access denied. You can only update your own profile." 
        });
      }
      
      let student;
      
      // Always update the existing authenticated student (never create new or update others)
      if (authenticatedStudent) {
        // Update the authenticated student's record
        validatedData.status = 'applied'; // Update status when completing onboarding
        validatedData.appliedAt = new Date();
        // Don't overwrite the existing OTP/password if it exists
        if (authenticatedStudent.password && !validatedData.password) {
          validatedData.password = authenticatedStudent.password;
        }
        await storage.updateStudent(authenticatedStudent.id, validatedData);
        student = await storage.getStudent(authenticatedStudent.id);
        
        // Log completion of onboarding
        await storage.createActivityLog({
          studentId: authenticatedStudent.id,
          activityType: 'onboarding_completed',
          description: `${validatedData.name} completed full profile onboarding`,
          metadata: { 
            email: validatedData.email, 
            hasResume: !!req.file,
            profileCompleted: true
          },
          ipAddress: req.ip || '',
          userAgent: req.get('User-Agent') || ''
        });
      }

      // Log resume upload activity after student is created/updated
      if (req.file && student) {
        setTimeout(async () => {
          try {
            await storage.createActivityLog({
              studentId: student.id,
              activityType: 'resume_uploaded',
              description: `${student.name || student.email} uploaded resume during onboarding`,
              metadata: { fileName: req.file?.originalname || '', fileSize: req.file?.size || 0 },
              ipAddress: req.ip || '',
              userAgent: req.get('User-Agent') || ''
            });
          } catch (error) {
            console.error('Error logging resume upload:', error);
          }
        }, 100);
      }

      res.json(student);
    } catch (error) {
      console.error('Error creating/updating student:', error);
      
      // Clean up uploaded file if error occurs
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      if (error instanceof z.ZodError) {
        console.error('Validation errors:', error.errors);
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        console.error('Full error details:', error);
        res.status(500).json({ 
          message: "Internal server error",

          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
  });

  // Get all students (admin only)
  app.get("/api/students", verifyToken, async (req, res) => {
    try {
      const { search, status } = req.query;
      
      let students;
      if (search) {
        students = await storage.searchStudents(search as string);
      } else if (status) {
        students = await storage.getStudentsByStatus(status as string);
      } else {
        students = await storage.getAllStudents();
      }
      
      res.json(students);
    } catch (error) {
      console.error('Error fetching students:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get single student (admin only)
  app.get("/api/students/:id", verifyToken, async (req, res) => {
    try {
      const student = await storage.getStudent(req.params.id);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      res.json(student);
    } catch (error) {
      console.error('Error fetching student:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Update student status (admin only)
  app.patch("/api/students/:id/status", verifyToken, async (req, res) => {
    try {
      const validatedData = updateStudentStatusSchema.parse(req.body);
      const student = await storage.updateStudentStatus(req.params.id, validatedData);
      
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      
      res.json(student);
    } catch (error) {
      console.error('Error updating student status:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Approve video resume (admin only)
  app.patch("/api/students/:id/approve-video", verifyToken, async (req, res) => {
    try {
      const student = await storage.updateStudent(req.params.id, {
        videoResumeApproved: true
      });
      
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      // Log activity
      await storage.createActivityLog({
        adminId: (req as any).admin.id,
        activityType: 'approve_video_resume',
        description: `Approved video resume for ${student.name}`,
        studentId: student.id,
        userAgent: req.get('User-Agent')
      });
      
      res.json(student);
    } catch (error) {
      console.error('Error approving video resume:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Profile photo upload routes
  app.post("/api/student/profile-photo/upload-url", verifyStudentToken, async (req, res) => {
    try {
      const { ObjectStorageService } = await import('./objectStorage');
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getProfilePhotoUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error('Error getting upload URL:', error);
      res.status(500).json({ message: "Failed to get upload URL" });
    }
  });

  app.patch("/api/student/profile-photo", verifyStudentToken, async (req, res) => {
    try {
      const { photoURL } = req.body;
      if (!photoURL) {
        return res.status(400).json({ message: "Photo URL is required" });
      }


      const { ObjectStorageService } = await import('./objectStorage');
      const objectStorageService = new ObjectStorageService();
      const normalizedPath = objectStorageService.normalizeProfilePhotoPath(photoURL);

      const student = await storage.updateStudent((req as any).student.id, {
        profilePhoto: normalizedPath
      });

      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      // Create notification for admin (skip if no admin available)
      try {
        const admins = await storage.getAllAdmins();
        if (admins && admins.length > 0) {
          await storage.createNotification({
            studentId: student.id,
            adminId: admins[0].id, // Use the first admin
            title: "Profile Photo Uploaded",
            message: `${student.name} has uploaded a new profile photo.`,
            read: false
          });
        }
      } catch (notificationError) {
        console.log('Could not create notification for profile photo upload:', notificationError);
        // Continue without notification - don't fail the main operation
      }

      // Log activity
      await storage.createActivityLog({
        adminId: null,
        activityType: 'profile_photo_uploaded',
        description: `${student.name} uploaded a profile photo`,
        studentId: student.id,
        userAgent: req.get('User-Agent')
      });

      res.json(student);
    } catch (error) {
      console.error('Error updating profile photo:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/profile-photos/:photoId", async (req, res) => {
    try {
      const { ObjectStorageService } = await import('./objectStorage');
      const objectStorageService = new ObjectStorageService();
      const photoFile = await objectStorageService.getProfilePhotoFile(`/profile-photos/${req.params.photoId}`);
      objectStorageService.downloadPhoto(photoFile, res);
    } catch (error) {
      console.error('Error serving photo:', error);
      if ((error as any).name === 'ObjectNotFoundError') {
        return res.status(404).json({ message: "Photo not found" });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Resume upload routes
  app.post("/api/student/resume/upload-url", verifyStudentToken, async (req, res) => {
    try {
      const { ObjectStorageService } = await import('./objectStorage');
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getResumeUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error('Error getting resume upload URL:', error);
      res.status(500).json({ message: "Failed to get upload URL" });
    }
  });

  app.patch("/api/student/resume", verifyStudentToken, async (req, res) => {
    try {
      const { resumeURL, fileName } = req.body;
      if (!resumeURL) {
        return res.status(400).json({ message: "Resume URL is required" });
      }

      const { ObjectStorageService } = await import('./objectStorage');
      const objectStorageService = new ObjectStorageService();
      const normalizedPath = objectStorageService.normalizeResumePath(resumeURL);

      const student = await storage.updateStudent((req as any).student.id, {
        resumeUrl: normalizedPath,
        resumeFileName: fileName || 'resume.pdf'
      });

      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      // Create notification for admin (skip if no admin available)
      try {
        const admins = await storage.getAllAdmins();
        if (admins && admins.length > 0) {
          await storage.createNotification({
            studentId: student.id,
            adminId: admins[0].id,
            title: "Resume Uploaded",
            message: `${student.name} has uploaded a new resume.`,
            read: false
          });
        }
      } catch (notificationError) {
        console.log('Could not create notification for resume upload:', notificationError);
      }

      // Log activity
      await storage.createActivityLog({
        adminId: null,
        activityType: 'resume_uploaded',
        description: `${student.name} uploaded a resume`,
        studentId: student.id,
        userAgent: req.get('User-Agent')
      });

      res.json(student);
    } catch (error) {
      console.error('Error updating resume:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Resume viewing endpoint for current student
  app.get("/api/student/resume/view", verifyStudentToken, async (req, res) => {
    try {
      const student = await storage.getStudent((req as any).student.id);
      if (!student || !student.resumeUrl) {
        return res.status(404).json({ message: "Resume not found" });
      }

      // Handle both local file paths and Google Cloud Storage URLs
      if (student.resumeUrl.startsWith('/uploads/')) {
        // Legacy local file path - serve directly from uploads directory
        const fs = await import('fs');
        const path = await import('path');
        
        const filePath = path.join(process.cwd(), student.resumeUrl);
        
        if (!fs.existsSync(filePath)) {
          return res.status(404).json({ message: "Resume file not found" });
        }

        res.set({
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'inline',
          'Cache-Control': 'private, max-age=3600'
        });

        return res.sendFile(filePath);
      } else if (student.resumeUrl.startsWith('https://storage.googleapis.com/')) {
        // New Google Cloud Storage URL
        const { ObjectStorageService } = await import('./objectStorage');
        const objectStorageService = new ObjectStorageService();
        
        const normalizedPath = objectStorageService.normalizeResumePath(student.resumeUrl);
        const resumeFile = await objectStorageService.getResumeFile(normalizedPath);
        objectStorageService.downloadResume(resumeFile, res);
      } else {
        return res.status(404).json({ message: "Invalid resume URL format" });
      }
    } catch (error) {
      console.error('Error serving student resume:', error);
      if ((error as any).name === 'ObjectNotFoundError') {
        return res.status(404).json({ message: "Resume not found" });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/resumes/:resumeId", verifyStudentToken, async (req, res) => {
    try {
      const { ObjectStorageService } = await import('./objectStorage');
      const objectStorageService = new ObjectStorageService();
      const resumeFile = await objectStorageService.getResumeFile(`/resumes/${req.params.resumeId}`);
      objectStorageService.downloadResume(resumeFile, res);
    } catch (error) {
      console.error('Error serving resume:', error);
      if ((error as any).name === 'ObjectNotFoundError') {
        return res.status(404).json({ message: "Resume not found" });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // University routes
  
  // Get all universities
  app.get("/api/universities", async (req, res) => {
    try {
      const { search } = req.query;
      
      let universities;
      if (search && typeof search === 'string') {
        universities = await storage.searchUniversities(search);
      } else {
        universities = await storage.getAllUniversities();
      }
      
      res.json(universities);
    } catch (error) {
      console.error('Error fetching universities:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Create new university
  app.post("/api/universities", async (req, res) => {
    try {
      const validatedData = insertUniversitySchema.parse(req.body);
      
      // Check if university already exists
      const existingUniversity = await storage.getUniversityByName(validatedData.name);
      if (existingUniversity) {
        return res.status(409).json({ message: "University already exists" });
      }

      const university = await storage.createUniversity(validatedData);
      res.json(university);
    } catch (error) {
      console.error('Error creating university:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Update university
  app.patch("/api/universities/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = insertUniversitySchema.partial().parse(req.body);
      
      const updatedUniversity = await storage.updateUniversity(id, validatedData);
      if (!updatedUniversity) {
        return res.status(404).json({ message: "University not found" });
      }
      
      res.json(updatedUniversity);
    } catch (error) {
      console.error('Error updating university:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Course management routes
  
  // Get all courses
  app.get("/api/courses", async (req, res) => {
    try {
      const { degree, category } = req.query;
      
      let courses;
      if (degree && typeof degree === 'string') {
        courses = await storage.getCoursesByDegree(degree);
      } else if (category && typeof category === 'string') {
        courses = await storage.getCoursesByCategory(category);
      } else {
        courses = await storage.getAllCourses();
      }
      
      res.json(courses);
    } catch (error) {
      console.error('Error fetching courses:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Create new course
  app.post("/api/courses", async (req, res) => {
    try {
      const validatedData = insertCourseSchema.parse(req.body);
      const course = await storage.createCourse(validatedData);
      res.json(course);
    } catch (error) {
      console.error('Error creating course:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Update course
  app.patch("/api/courses/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = insertCourseSchema.partial().parse(req.body);
      
      const updatedCourse = await storage.updateCourse(id, validatedData);
      if (!updatedCourse) {
        return res.status(404).json({ message: "Course not found" });
      }
      
      res.json(updatedCourse);
    } catch (error) {
      console.error('Error updating course:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // ============================================
  // Available Roles API Endpoints (for internship roles)
  // ============================================

  // Get all available roles
  app.get("/api/available-roles", async (req, res) => {
    try {
      const roles = await storage.getAllAvailableRoles();
      res.json(roles);
    } catch (error) {
      console.error('Error fetching available roles:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Admin routes for managing available roles
  app.get("/api/admin/available-roles", verifyToken, async (req, res) => {
    try {
      const roles = await storage.getAllAvailableRoles();
      res.json(roles);
    } catch (error) {
      console.error('Error fetching available roles for admin:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Create new available role (admin only)
  app.post("/api/admin/available-roles", verifyToken, async (req, res) => {
    try {
      const validatedData = insertAvailableRoleSchema.parse(req.body);
      
      // Check if role already exists
      const existingRole = await storage.getAvailableRoleByName(validatedData.name);
      if (existingRole) {
        return res.status(409).json({ message: "Role already exists" });
      }

      const role = await storage.createAvailableRole(validatedData);
      
      // Log activity
      await storage.createActivityLog({
        adminId: req.admin.id,
        activityType: 'role_created',
        description: `Admin created available role: ${role.name}`,
        metadata: { roleId: role.id, roleName: role.name, category: role.category },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      res.json(role);
    } catch (error) {
      console.error('Error creating available role:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Update available role (admin only)
  app.patch("/api/admin/available-roles/:id", verifyToken, async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = updateAvailableRoleSchema.parse(req.body);
      
      const updatedRole = await storage.updateAvailableRole(id, validatedData);
      if (!updatedRole) {
        return res.status(404).json({ message: "Available role not found" });
      }
      
      // Log activity
      await storage.createActivityLog({
        adminId: req.admin.id,
        activityType: 'role_updated',
        description: `Admin updated available role: ${updatedRole.name}`,
        metadata: { roleId: updatedRole.id, roleName: updatedRole.name, changes: validatedData },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      res.json(updatedRole);
    } catch (error) {
      console.error('Error updating available role:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Delete available role (admin only)
  app.delete("/api/admin/available-roles/:id", verifyToken, async (req, res) => {
    try {
      const { id } = req.params;
      
      // Get role before deletion for logging
      const role = await storage.getAvailableRoleById(id);
      if (!role) {
        return res.status(404).json({ message: "Available role not found" });
      }
      
      const success = await storage.deleteAvailableRole(id);
      if (!success) {
        return res.status(404).json({ message: "Available role not found" });
      }
      
      // Log activity
      await storage.createActivityLog({
        adminId: req.admin.id,
        activityType: 'role_deleted',
        description: `Admin deleted available role: ${role.name}`,
        metadata: { roleId: role.id, roleName: role.name, category: role.category },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      res.json({ message: "Available role deleted successfully" });
    } catch (error) {
      console.error('Error deleting available role:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Skills management routes
  
  // Get most common skills from student selections
  app.get("/api/skills/common", async (req, res) => {
    try {
      const { category } = req.query;
      const mostCommonSkills = await storage.getMostCommonSkills(category as string);
      res.json(mostCommonSkills);
    } catch (error) {
      console.error('Error fetching common skills:', error);
      res.status(500).json({ message: 'Failed to fetch common skills' });
    }
  });

  // Get skills with enhanced filtering and academic stream mapping
  app.get("/api/skills", async (req, res) => {
    try {
      const { category, course, role, courseName, degree, priority } = req.query;
      
      let skills;
      
      // Enhanced academic stream mapping with priority
      if (priority && courseName && typeof courseName === 'string') {
        const skillsWithPriority = await storage.getSkillsWithStreamPriority(
          courseName, 
          degree && typeof degree === 'string' ? degree : undefined,
          category && typeof category === 'string' ? category as 'hard' | 'soft' : undefined
        );
        skills = {
          highlyRelevant: skillsWithPriority.highlyRelevant,
          relevant: skillsWithPriority.relevant,
          other: skillsWithPriority.other
        };
      } else if (courseName && typeof courseName === 'string') {
        skills = await storage.getSkillsByAcademicStream(
          courseName, 
          degree && typeof degree === 'string' ? degree : undefined
        );
      } else if (category && typeof category === 'string') {
        skills = await storage.getSkillsByCategory(category as 'hard' | 'soft');
      } else if (course && typeof course === 'string') {
        skills = await storage.getSkillsByCourse(course);
      } else if (role && typeof role === 'string') {
        skills = await storage.getSkillsByRole(role);
      } else {
        skills = await storage.getAllSkills();
      }
      
      res.json(skills);
    } catch (error) {
      console.error('Error fetching skills:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Create new skill
  app.post("/api/skills", async (req, res) => {
    try {
      const validatedData = insertSkillsMasterSchema.parse(req.body);
      const skill = await storage.createSkill(validatedData);
      res.json(skill);
    } catch (error) {
      console.error('Error creating skill:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Admin skills management routes
  app.get("/api/admin/skills", verifyToken, async (req, res) => {
    try {
      const skills = await storage.getAllSkills();
      res.json(skills);
    } catch (error) {
      console.error('Error fetching all skills:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/admin/skills", verifyToken, async (req, res) => {
    try {
      const validatedData = insertSkillsMasterSchema.parse(req.body);
      const skill = await storage.createSkill(validatedData);
      
      // Log activity
      await storage.createActivityLog({
        adminId: req.admin.id,
        activityType: 'skill_created',
        description: `Admin created skill: ${skill.name}`,
        metadata: { skillId: skill.id, skillName: skill.name, category: skill.category },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      res.json(skill);
    } catch (error) {
      console.error('Error creating skill:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.put("/api/admin/skills/:id", verifyToken, async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = updateSkillsMasterSchema.parse(req.body);
      
      const updatedSkill = await storage.updateSkill(id, validatedData);
      if (!updatedSkill) {
        return res.status(404).json({ message: "Skill not found" });
      }
      
      // Log activity
      await storage.createActivityLog({
        adminId: req.admin.id,
        activityType: 'skill_updated',
        description: `Admin updated skill: ${updatedSkill.name}`,
        metadata: { skillId: updatedSkill.id, skillName: updatedSkill.name, changes: validatedData },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      res.json(updatedSkill);
    } catch (error) {
      console.error('Error updating skill:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.delete("/api/admin/skills/:id", verifyToken, async (req, res) => {
    try {
      const { id } = req.params;
      
      // Get skill before deletion for logging
      const skill = await storage.getSkillById(id);
      if (!skill) {
        return res.status(404).json({ message: "Skill not found" });
      }
      
      await storage.deleteSkill(id);
      
      // Log activity
      await storage.createActivityLog({
        adminId: req.admin.id,
        activityType: 'skill_deleted',
        description: `Admin deleted skill: ${skill.name}`,
        metadata: { skillId: skill.id, skillName: skill.name, category: skill.category },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      res.json({ message: "Skill deleted successfully" });
    } catch (error) {
      console.error('Error deleting skill:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // CSV upload endpoint for skills
  app.post('/api/admin/skills/upload-csv', upload.single('csvFile'), verifyToken, async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No CSV file uploaded' });
      }

      const fs = require('fs');
      const csv = require('csv-parse');
      
      const skills: any[] = [];
      
      // Parse CSV file
      fs.createReadStream(req.file.path)
        .pipe(csv.parse({ 
          headers: true, 
          skip_empty_lines: true 
        }))
        .on('data', (row: any) => {
          try {
            const skill = {
              name: row.name?.trim(),
              category: row.category?.trim() || 'Technology',
              skillType: row.skillType?.trim() || null,
              description: row.description?.trim() || null,
              marketDemand: row.marketDemand?.trim() || null,
              verified: row.verified === 'true' || row.verified === true,
              isActive: true,
              aliases: row.aliases ? JSON.parse(row.aliases) : [],
              parentSkill: row.parentSkill?.trim() || null,
              childSkills: row.childSkills ? JSON.parse(row.childSkills) : [],
              ecosystem: row.ecosystem ? JSON.parse(row.ecosystem) : [],
              careerPaths: row.careerPaths ? JSON.parse(row.careerPaths) : [],
              relevantCourses: [],
              relevantRoles: [],
            };
            
            if (skill.name) {
              skills.push(skill);
            }
          } catch (parseError) {
            console.warn('Failed to parse row:', row, parseError);
          }
        })
        .on('end', async () => {
          try {
            // Create skills in database
            let createdCount = 0;
            for (const skillData of skills) {
              try {
                await storage.createSkill(skillData);
                createdCount++;
              } catch (error) {
                console.warn('Failed to create skill:', skillData.name, error);
              }
            }
            
            // Clean up uploaded file
            fs.unlinkSync(req.file.path);
            
            res.json({ 
              message: 'CSV uploaded successfully',
              count: createdCount,
              total: skills.length
            });
          } catch (error) {
            console.error('Failed to process CSV:', error);
            res.status(500).json({ error: 'Failed to process CSV data' });
          }
        })
        .on('error', (error: any) => {
          console.error('CSV parsing error:', error);
          res.status(400).json({ error: 'Failed to parse CSV file' });
        });
        
    } catch (error) {
      console.error('CSV upload error:', error);
      res.status(500).json({ error: 'Failed to upload CSV' });
    }
  });

  // Activity logs routes
  app.get("/api/admin/activity-logs/:limit?", verifyToken, async (req, res) => {
    try {
      const { limit: paramLimit } = req.params;
      const { limit: queryLimit } = req.query;
      const limitNum = paramLimit ? parseInt(paramLimit, 10) : 
                       (queryLimit && typeof queryLimit === 'string' ? parseInt(queryLimit, 10) : 50);
      
      const logs = await storage.getActivityLogs(limitNum);
      res.json(logs);
    } catch (error) {
      console.error('Error fetching activity logs:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // CSV upload endpoint for students
  app.post('/api/admin/students/csv-upload', csvUpload.single('csvFile'), verifyToken, async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No CSV file uploaded' });
      }

      // Parse CSV file
      const csvData = fs.readFileSync(req.file.path, 'utf8');
      const records = parse(csvData, {
        columns: true,
        skip_empty_lines: true,
        trim: true
      });

      // Validation and processing results
      const results = {
        created: 0,
        updated: 0,
        errors: []
      };

      // Process each row
      for (let i = 0; i < records.length; i++) {
        const row = records[i];
        const rowNumber = i + 2; // +2 because row 1 is header
        
        try {
          // Parse and validate required fields
          if (!row.name || !row.email || !row.phone || !row.university) {
            results.errors.push({
              row: rowNumber,
              field: 'required',
              message: 'Missing required fields (name, email, phone, university)'
            });
            continue;
          }

          // Validate email format
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(row.email)) {
            results.errors.push({
              row: rowNumber,
              field: 'email',
              message: 'Invalid email format'
            });
            continue;
          }

          // Parse skills
          const parseSkills = (skillsStr: string) => {
            if (!skillsStr) return [];
            return skillsStr.split(';').map(skill => {
              const [skillName, proficiency] = skill.split(':');
              return {
                skillId: '',
                skillName: skillName?.trim() || '',
                proficiency: proficiency?.trim() || 'know_about'
              };
            }).filter(skill => skill.skillName);
          };

          // Parse projects
          const parseProjects = (projectsStr: string) => {
            if (!projectsStr) return [];
            return projectsStr.split(';').map(project => {
              const [title, description, skillsUsed, link] = project.split('|');
              return {
                title: title?.trim() || '',
                description: description?.trim() || '',
                skillsUsed: skillsUsed?.split(',').map(s => s.trim()).filter(Boolean) || [],
                link: link?.trim() || ''
              };
            }).filter(project => project.title);
          };

          // Parse achievements
          const parseAchievements = (achievementsStr: string) => {
            if (!achievementsStr) return [];
            return achievementsStr.split(';').map(achievement => {
              const [title, description, organization, date] = achievement.split('|');
              return {
                type: 'other' as const,
                title: title?.trim() || '',
                description: description?.trim() || '',
                organization: organization?.trim() || '',
                date: date?.trim() || ''
              };
            }).filter(achievement => achievement.title);
          };

          // Parse languages
          const parseLanguages = (languagesStr: string) => {
            if (!languagesStr) return [];
            return languagesStr.split(';').map(lang => {
              const [language, proficiency] = lang.split(':');
              return {
                language: language?.trim() || '',
                proficiency: proficiency?.trim() || 'basic'
              };
            }).filter(lang => lang.language);
          };

          // Build student data object
          const studentData = {
            name: row.name.trim(),
            email: row.email.trim().toLowerCase(),
            phone: row.phone.trim().replace(/\D/g, ''),
            university: row.university.trim(),
            degree: row.degree?.trim() || '',
            course: row.course?.trim() || '',
            year: row.year?.trim() || '',
            hardSkills: parseSkills(row.hardSkills || ''),
            softSkills: parseSkills(row.softSkills || ''),
            internshipRole: row.internshipRole?.trim() || '',
            internshipMode: row.internshipMode?.trim() || '',
            internshipCity: row.internshipCity?.trim() || '',
            internshipDuration: row.internshipDuration?.trim() || '',
            stipendExpectation: row.stipendExpectation ? parseInt(row.stipendExpectation) : null,
            projects: parseProjects(row.projects || ''),
            achievements: parseAchievements(row.achievements || ''),
            languages: parseLanguages(row.languages || ''),
            status: row.status?.trim() || 'invited'
          };

          // Check if student exists
          const existingStudent = await storage.getStudentByEmail(studentData.email);
          
          if (existingStudent) {
            // Update existing student
            await storage.updateStudent(existingStudent.id, studentData);
            results.updated++;
            
            // Log activity
            await storage.createActivityLog({
              adminId: req.admin.id,
              activityType: 'student_updated',
              description: `Admin updated student via CSV: ${studentData.name}`,
              metadata: { studentEmail: studentData.email, source: 'csv_upload' },
              ipAddress: req.ip,
              userAgent: req.get('User-Agent')
            });
          } else {
            // Create new student
            const newStudent = await storage.createStudent(studentData);
            results.created++;
            
            // Log activity
            await storage.createActivityLog({
              adminId: req.admin.id,
              activityType: 'student_created',
              description: `Admin created student via CSV: ${studentData.name}`,
              metadata: { studentId: newStudent.id, studentEmail: studentData.email, source: 'csv_upload' },
              ipAddress: req.ip,
              userAgent: req.get('User-Agent')
            });
          }

        } catch (error) {
          console.error(`Error processing row ${rowNumber}:`, error);
          results.errors.push({
            row: rowNumber,
            field: 'processing',
            message: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      // Clean up uploaded file
      fs.unlinkSync(req.file.path);

      // Return results
      res.json(results);
      
    } catch (error) {
      console.error('CSV upload error:', error);
      
      // Clean up file if it exists
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      res.status(500).json({ 
        message: 'Failed to process CSV file',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Admin manual student creation endpoint
  app.post('/api/admin/students', verifyToken, async (req: any, res) => {
    try {
      const { name, email, phone, graduationYear } = req.body;

      // Basic validation
      if (!name || !email || !phone || !graduationYear) {
        return res.status(400).json({ 
          message: "All fields are required: name, email, phone, graduationYear" 
        });
      }

      // Generate 4-digit OTP/password
      const otp = Math.floor(1000 + Math.random() * 9000).toString();

      // Prepare student data for storage
      const studentData = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.replace(/\D/g, ''), // Remove non-digits
        year: graduationYear, // Map to existing year field
        university: 'Not Specified', // Default value since it's required but not in form
        otp,
        status: 'invited',
        // Set defaults for other required fields
        hardSkills: [],
        softSkills: [],
        projects: [],
        achievements: [],
        languages: []
      };

      // Create student
      const student = await storage.createStudent(studentData);

      // Log activity
      await storage.createActivityLog({
        adminId: req.admin.id,
        activityType: 'student_created',
        description: `Admin manually created student: ${student.name}`,
        metadata: { 
          studentId: student.id, 
          studentEmail: student.email, 
          source: 'manual_form'
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });

      // Return student data with OTP visible to admin
      res.json({
        ...student,
        otp // Include OTP in response for admin to see
      });
    } catch (error) {
      console.error('Error creating student manually:', error);
      
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      } else {
        res.status(500).json({ 
          message: "Failed to create student",
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
  });

  // Admin authentication routes
  
  // Create admin account (one-time setup)
  app.post("/api/admin/create", async (req, res) => {
    try {
      const { email, password, name } = req.body;
      
      if (!email || !password || !name) {
        return res.status(400).json({ message: "Email, password, and name are required" });
      }

      // Check if admin already exists
      const existingAdmin = await storage.getAdminByEmail(email);
      if (existingAdmin) {
        return res.status(409).json({ message: "Admin account already exists" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const admin = await storage.createAdmin({
        email,
        password: hashedPassword,
        name
      });

      res.json({
        message: "Admin account created successfully",
        admin: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
        }
      });
    } catch (error) {
      console.error('Error creating admin account:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Admin login
  app.post("/api/admin/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      const admin = await storage.getAdminByEmail(email);
      if (!admin) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isValidPassword = await bcrypt.compare(password, admin.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const token = jwt.sign({ id: admin.id, email: admin.email }, JWT_SECRET, { expiresIn: '24h' });
      
      res.json({
        token,
        admin: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
        }
      });
    } catch (error) {
      console.error('Error during admin login:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get dashboard metrics (admin only)
  app.get("/api/admin/metrics", verifyToken, async (req, res) => {
    try {
      const allStudents = await storage.getAllStudents();
      
      const metrics = {
        total: allStudents.length,
        invited: allStudents.filter(s => s.status === 'invited').length,
        applied: allStudents.filter(s => s.status === 'applied').length,
        underReview: allStudents.filter(s => s.status === 'under_review').length,
        accepted: allStudents.filter(s => s.status === 'accepted').length,
        live: allStudents.filter(s => s.status === 'live').length,
      };
      
      res.json(metrics);
    } catch (error) {
      console.error('Error fetching metrics:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Send notification to student (admin only)
  // Send notification to specific student
  app.post("/api/admin/notifications/send", verifyToken, async (req: any, res) => {
    try {
      const { studentId, title, body } = req.body;
      
      if (!studentId || !title || !body) {
        return res.status(400).json({ message: "Student ID, title, and body are required" });
      }

      // Verify student exists
      const student = await storage.getStudent(studentId);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      // Create notification in database
      const notification = await storage.createNotification({
        studentId,
        adminId: req.admin.id,
        title,
        message: body
      });

      // Send browser notification (in a real app, this would use web push)
      console.log(`Browser notification sent to student ${studentId}: ${title} - ${body}`);
      
      res.json({ 
        success: true, 
        message: "Notification sent successfully",
        notification 
      });
    } catch (error) {
      console.error('Error sending notification:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Broadcast notification to all students
  app.post("/api/admin/notifications/broadcast", verifyToken, async (req: any, res) => {
    try {
      const { title, body } = req.body;
      
      if (!title || !body) {
        return res.status(400).json({ message: "Title and body are required" });
      }

      // Get all students
      const students = await storage.getAllStudents();
      
      if (students.length === 0) {
        return res.status(404).json({ message: "No students found" });
      }

      // Create notifications for all students
      const notifications = [];
      for (const student of students) {
        const notification = await storage.createNotification({
          studentId: student.id,
          adminId: req.admin.id,
          title,
          message: body
        });
        notifications.push(notification);
      }

      // Send browser notifications (in a real app, this would use web push)
      console.log(`Broadcast notification sent to ${students.length} students: ${title} - ${body}`);
      
      res.json({ 
        success: true, 
        message: `Notification broadcasted to ${students.length} students`,
        count: students.length,
        notifications
      });
    } catch (error) {
      console.error('Error broadcasting notification:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Set assessment URLs for student (admin only)
  app.post("/api/admin/assessment-links", verifyToken, async (req: any, res) => {
    try {
      const { studentId, videoResumeUrl, psychometricUrl } = req.body;
      
      if (!studentId || (!videoResumeUrl && !psychometricUrl)) {
        return res.status(400).json({ message: "Student ID and at least one assessment URL are required" });
      }

      // Verify student exists
      const student = await storage.getStudent(studentId);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      const updatedStudent = await storage.setStudentAssessmentUrls(studentId, {
        videoIntro: videoResumeUrl || undefined,
        psychometricResults: psychometricUrl || undefined
      });
      
      res.json({
        message: "Assessment URLs updated successfully",
        student: updatedStudent
      });
    } catch (error) {
      console.error('Error setting assessment URLs:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get assessment URLs for student (admin only)
  app.get("/api/admin/assessment-links/:studentId", verifyToken, async (req, res) => {
    try {
      const student = await storage.getStudent(req.params.studentId);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      
      res.json({ 
        videoResumeUrl: student.videoIntro,
        psychometricUrl: student.psychometricResults 
      });
    } catch (error) {
      console.error('Error fetching assessment URLs:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get assessment URLs for current student (student only)
  app.get("/api/student/assessment-links", verifyStudentToken, async (req: any, res) => {
    try {
      const student = await storage.getStudent(req.student.id);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      
      res.json({ 
        videoResumeUrl: student.videoIntro,
        psychometricUrl: student.psychometricResults 
      });
    } catch (error) {
      console.error('Error fetching student assessment URLs:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Update student ranking (admin only)
  app.patch("/api/admin/students/:studentId/ranking", verifyToken, async (req: any, res) => {
    try {
      const { studentId } = req.params;
      const { overallRank, qualificationScore, isQualified, positionRankings, improvementAreas } = req.body;
      
      if (!studentId) {
        return res.status(400).json({ message: "Student ID is required" });
      }

      const student = await storage.updateStudent(studentId, {
        overallRank,
        qualificationScore,
        isQualified,
        positionRankings,
        improvementAreas
      });

      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      res.json({
        message: "Student ranking updated successfully",
        student
      });
    } catch (error) {
      console.error('Error updating student ranking:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Send message (admin only)
  app.post("/api/admin/messages/send", verifyToken, async (req: any, res) => {
    try {
      const { studentId, content } = req.body;
      
      if (!studentId || !content) {
        return res.status(400).json({ message: "Student ID and content are required" });
      }

      const message = await storage.sendMessage({
        studentId,
        adminId: req.admin.id,
        content,
        senderType: 'admin',
        senderId: req.admin.id,
        isRead: false,
      });
      
      res.json({
        message: "Message sent successfully",
        data: message
      });
    } catch (error) {
      console.error('Error sending admin message:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get conversation messages (admin only)
  app.get("/api/admin/messages/:studentId", verifyToken, async (req: any, res) => {
    try {
      const messages = await storage.getConversationMessages(req.params.studentId, req.admin.id);
      
      // Mark messages as read for this admin
      await storage.markMessagesAsRead(req.params.studentId, req.admin.id, req.admin.id, 'admin');
      
      res.json(messages);
    } catch (error) {
      console.error('Error fetching admin conversation messages:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get all conversations for admin (admin only)
  app.get("/api/admin/conversations", verifyToken, async (req: any, res) => {
    try {
      const conversations = await storage.getAdminConversations(req.admin.id);
      res.json(conversations);
    } catch (error) {
      console.error('Error fetching admin conversations:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Update student message permissions (admin only)
  app.patch("/api/admin/students/:id/permissions", verifyToken, async (req: any, res) => {
    try {
      const { canSendMessages } = req.body;
      
      if (typeof canSendMessages !== 'boolean') {
        return res.status(400).json({ message: "canSendMessages must be a boolean" });
      }

      const updatedStudent = await storage.updateStudentPermissions(req.params.id, {
        canSendMessages
      });
      
      if (!updatedStudent) {
        return res.status(404).json({ message: "Student not found" });
      }
      
      res.json({
        message: `Student messaging permissions ${canSendMessages ? 'enabled' : 'disabled'}`,
        student: updatedStudent
      });
    } catch (error) {
      console.error('Error updating student permissions:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Update student availability period (admin only)
  app.patch("/api/admin/students/:id/availability", verifyToken, async (req: any, res) => {
    try {
      const availabilityData = req.body;
      
      const updatedStudent = await storage.updateStudentAvailability(req.params.id, availabilityData);
      
      if (!updatedStudent) {
        return res.status(404).json({ message: "Student not found" });
      }
      
      res.json({
        message: "Student availability updated successfully",
        student: updatedStudent
      });
    } catch (error) {
      console.error('Error updating student availability:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get students with expired availability (admin only)
  app.get("/api/admin/students/expired-availability", verifyToken, async (req: any, res) => {
    try {
      const expiredStudents = await storage.getExpiredAvailabilityStudents();
      res.json(expiredStudents);
    } catch (error) {
      console.error('Error fetching expired availability students:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Export students to CSV (admin only)
  app.post("/api/admin/students/export-csv", verifyToken, async (req: any, res) => {
    try {
      const { fields, studentIds } = req.body;
      
      if (!fields || !Array.isArray(fields) || fields.length === 0) {
        return res.status(400).json({ message: "Fields array is required" });
      }
      
      // Get students data
      const allStudents = await storage.getAllStudents();
      const studentsToExport = studentIds && studentIds.length > 0 
        ? allStudents.filter(s => studentIds.includes(s.id))
        : allStudents;
      
      if (studentsToExport.length === 0) {
        return res.status(400).json({ message: "No students found to export" });
      }
      
      // Generate CSV content
      const csvHeaders = fields.join(',');
      const csvRows = studentsToExport.map(student => {
        return fields.map(field => {
          let value = (student as any)[field];
          
          // Handle different data types
          if (value === null || value === undefined) {
            return '';
          }
          
          // Handle arrays (skills, preferred roles)
          if (Array.isArray(value)) {
            return `"${value.join('; ')}"`;
          }
          
          // Handle dates
          if (value instanceof Date) {
            return `"${value.toISOString().split('T')[0]}"`;
          }
          
          // Handle boolean values
          if (typeof value === 'boolean') {
            return value ? 'Yes' : 'No';
          }
          
          // Handle strings (escape quotes)
          if (typeof value === 'string') {
            return `"${value.replace(/"/g, '""')}"`;
          }
          
          return `"${value}"`;
        }).join(',');
      });
      
      const csvContent = [csvHeaders, ...csvRows].join('\n');
      
      // Set headers for file download
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="students-export-${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csvContent);
      
    } catch (error) {
      console.error('Error exporting students to CSV:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Submit assessment completion (student only)
  app.post("/api/student/assessment-complete", verifyStudentToken, async (req: any, res) => {
    try {
      const { assessmentType, uploadUrl } = req.body;
      
      if (!assessmentType || !uploadUrl) {
        return res.status(400).json({ message: "Assessment type and upload URL are required" });
      }

      const updateData: any = {};
      if (assessmentType === 'video') {
        updateData.videoIntro = uploadUrl;
      } else if (assessmentType === 'psychometric') {
        updateData.psychometricResults = uploadUrl;
      } else {
        return res.status(400).json({ message: "Invalid assessment type" });
      }

      const updatedStudent = await storage.updateStudent(req.studentId, updateData);
      
      res.json({
        message: "Assessment completion recorded successfully",
        student: updatedStudent
      });
    } catch (error) {
      console.error('Error recording assessment completion:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Update student profile (student only)
  app.put("/api/student/profile", verifyStudentToken, async (req: any, res) => {
    try {
      const updateData = req.body;
      
      // Remove fields that shouldn't be updated by students
      delete updateData.id;
      delete updateData.email; // Email changes require special handling
      delete updateData.password;
      delete updateData.status;
      delete updateData.appliedAt;
      delete updateData.createdAt;
      delete updateData.updatedAt;
      delete updateData.canSendMessages; // Only admin can change this
      delete updateData.availabilityExpired; // System managed
      
      const updatedStudent = await storage.updateStudent(req.student.id, {
        ...updateData,
        updatedAt: new Date()
      });
      
      // Automatically set status to review_required when student updates profile
      await storage.setStudentStatusToReviewRequired(req.student.id, "Student updated their profile");
      
      // Log activity
      await storage.createActivityLog({
        studentId: req.student.id,
        activityType: 'profile_updated',
        description: `Student ${updatedStudent?.name || updatedStudent?.email} updated their profile`,
        metadata: { changes: Object.keys(updateData), studentEmail: updatedStudent?.email || '' },
        ipAddress: req.ip || '',
        userAgent: req.get('User-Agent') || ''
      });
      
      // Notify all admins about the profile update
      const admins = await storage.getAllAdmins();
      for (const admin of admins) {
        await storage.createAdminNotificationForStatusChange(
          req.student.id, 
          admin.id, 
          "Student updated their profile - review required"
        );
      }
      
      res.json({
        message: "Profile updated successfully",
        student: updatedStudent
      });
    } catch (error) {
      console.error('Error updating student profile:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Project management routes for students
  
  // Add project
  app.post("/api/student/projects", verifyStudentToken, async (req: any, res) => {
    try {
      const { title, description, skillsUsed, link, fileUrl, fileName } = req.body;
      
      if (!title || !description) {
        return res.status(400).json({ message: "Title and description are required" });
      }

      const student = await storage.getStudent(req.student.id);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      const newProject = {
        id: Date.now().toString() + Math.random().toString(36).substring(2),
        title,
        description,
        skillsUsed: skillsUsed || [],
        link: link || null,
        fileUrl: fileUrl || null,
        fileName: fileName || null,
        createdAt: new Date().toISOString()
      };

      const currentProjects = student.projects || [];
      const updatedProjects = [...currentProjects, newProject];

      await storage.updateStudent(req.student.id, {
        projects: updatedProjects,
        updatedAt: new Date()
      });

      // Log activity
      await storage.createActivityLog({
        studentId: req.student.id,
        activityType: 'project_added',
        description: `${student.name} added project: ${title}`,
        metadata: { 
          projectId: newProject.id, 
          projectTitle: title, 
          skillsUsed: skillsUsed || [],
          hasLink: !!link,
          hasFile: !!fileUrl
        },
        ipAddress: req.ip || '',
        userAgent: req.get('User-Agent') || ''
      });

      res.json({ 
        message: "Project added successfully", 
        project: newProject,
        totalProjects: updatedProjects.length 
      });
    } catch (error) {
      console.error('Error adding project:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Update project
  app.put("/api/student/projects/:projectId", verifyStudentToken, async (req: any, res) => {
    try {
      const { projectId } = req.params;
      const { title, description, skillsUsed, link, fileUrl, fileName } = req.body;

      if (!title || !description) {
        return res.status(400).json({ message: "Title and description are required" });
      }

      const student = await storage.getStudent(req.student.id);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      const currentProjects = student.projects || [];
      const projectIndex = currentProjects.findIndex((p: any) => p.id === projectId);
      
      if (projectIndex === -1) {
        return res.status(404).json({ message: "Project not found" });
      }

      const oldProject = currentProjects[projectIndex];
      const updatedProject = {
        ...oldProject,
        title,
        description,
        skillsUsed: skillsUsed || [],
        link: link || null,
        fileUrl: fileUrl || null,
        fileName: fileName || null,
        updatedAt: new Date().toISOString()
      };

      const updatedProjects = [...currentProjects];
      updatedProjects[projectIndex] = updatedProject;

      await storage.updateStudent(req.student.id, {
        projects: updatedProjects,
        updatedAt: new Date()
      });

      // Log activity
      await storage.createActivityLog({
        studentId: req.student.id,
        activityType: 'project_updated',
        description: `${student.name} updated project: ${title}`,
        metadata: { 
          projectId: projectId, 
          projectTitle: title,
          oldTitle: oldProject.title,
          skillsUsed: skillsUsed || [],
          hasLink: !!link,
          hasFile: !!fileUrl
        },
        ipAddress: req.ip || '',
        userAgent: req.get('User-Agent') || ''
      });

      res.json({ 
        message: "Project updated successfully", 
        project: updatedProject 
      });
    } catch (error) {
      console.error('Error updating project:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Delete project
  app.delete("/api/student/projects/:projectId", verifyStudentToken, async (req: any, res) => {
    try {
      const { projectId } = req.params;

      const student = await storage.getStudent(req.student.id);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      const currentProjects = student.projects || [];
      const projectToDelete = currentProjects.find((p: any) => p.id === projectId);
      
      if (!projectToDelete) {
        return res.status(404).json({ message: "Project not found" });
      }

      const updatedProjects = currentProjects.filter((p: any) => p.id !== projectId);

      await storage.updateStudent(req.student.id, {
        projects: updatedProjects,
        updatedAt: new Date()
      });

      // Log activity
      await storage.createActivityLog({
        studentId: req.student.id,
        activityType: 'project_deleted',
        description: `${student.name} deleted project: ${projectToDelete.title}`,
        metadata: { 
          projectId: projectId, 
          projectTitle: projectToDelete.title,
          skillsUsed: projectToDelete.skillsUsed || []
        },
        ipAddress: req.ip || '',
        userAgent: req.get('User-Agent') || ''
      });

      res.json({ 
        message: "Project deleted successfully",
        totalProjects: updatedProjects.length 
      });
    } catch (error) {
      console.error('Error deleting project:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get student's projects
  app.get("/api/student/projects", verifyStudentToken, async (req: any, res) => {
    try {
      const student = await storage.getStudent(req.student.id);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      const projects = student.projects || [];
      res.json(projects);
    } catch (error) {
      console.error('Error fetching projects:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Send message (student only)
  app.post("/api/student/messages/send", verifyStudentToken, async (req: any, res) => {
    try {
      const { adminId, content } = req.body;
      
      if (!adminId || !content) {
        return res.status(400).json({ message: "Admin ID and content are required" });
      }

      const message = await storage.sendMessage({
        studentId: req.student.id,
        adminId,
        content,
        senderType: 'student',
        senderId: req.student.id,
        isRead: false,
      });
      
      res.json({
        message: "Message sent successfully",
        data: message
      });
    } catch (error) {
      console.error('Error sending message:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get conversation messages (student only)
  app.get("/api/student/messages/:adminId", verifyStudentToken, async (req: any, res) => {
    try {
      const messages = await storage.getConversationMessages(req.student.id, req.params.adminId);
      
      // Mark messages as read for this student
      await storage.markMessagesAsRead(req.student.id, req.params.adminId, req.student.id, 'student');
      
      res.json(messages);
    } catch (error) {
      console.error('Error fetching conversation messages:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get all conversations for student (student only)
  app.get("/api/student/conversations", verifyStudentToken, async (req: any, res) => {
    try {
      const conversations = await storage.getStudentConversations(req.student.id);
      res.json(conversations);
    } catch (error) {
      console.error('Error fetching student conversations:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Create test student account (development only)
  app.post("/api/create-test-student", async (req, res) => {
    if (process.env.NODE_ENV === 'production') {
      return res.status(404).json({ message: "Not found" });
    }
    
    try {
      const hashedPassword = await bcrypt.hash("testpass123", 10);
      
      const testStudent = await storage.createStudent({
        name: "Test Student",
        email: "test@student.com",
        phone: "+91-9876543210",
        university: "Test University",
        course: "Computer Science Engineering",
        year: "2025",
        technicalSkills: [
          { skill: "JavaScript", proficiency: "advanced" },
          { skill: "React", proficiency: "intermediate" },
          { skill: "Node.js", proficiency: "intermediate" },
          { skill: "Python", proficiency: "beginner" }
        ],
        softSkills: [
          { skill: "Communication", proficiency: "advanced" },
          { skill: "Leadership", proficiency: "intermediate" },
          { skill: "Problem Solving", proficiency: "advanced" }
        ],
        projects: [
          {
            title: "E-commerce Web App",
            description: "Built a full-stack e-commerce application with React and Node.js",
            skillsUsed: ["JavaScript", "React", "Node.js"],
            link: "https://github.com/test/ecommerce"
          }
        ],
        startDate: "immediate",
        duration: "up_to_6_months",
        preferredRoles: ["frontend_developer", "fullstack_developer"],
        password: hashedPassword
      });

      res.json({ 
        message: "Test student created successfully",
        credentials: {
          email: "test@student.com",
          password: "testpass123"
        },
        studentId: testStudent.id 
      });
    } catch (error) {
      console.error('Error creating test student:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Serve uploaded files
  app.use('/uploads', (req, res, next) => {
    // Only allow access to uploaded files for authenticated admins
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'Access denied' });
    }
    
    try {
      jwt.verify(token, JWT_SECRET);
      next();
    } catch {
      res.status(401).json({ message: 'Invalid token' });
    }
  });

  // Create uploads directory if it doesn't exist
  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const httpServer = createServer(app);
  return httpServer;
}
