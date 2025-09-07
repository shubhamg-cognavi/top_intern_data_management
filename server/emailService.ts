import * as postmark from 'postmark';
import { randomBytes } from 'crypto';

if (!process.env.POSTMARK_API_TOKEN) {
  throw new Error("POSTMARK_API_TOKEN environment variable must be set");
}

const client = new postmark.ServerClient(process.env.POSTMARK_API_TOKEN);

export interface EmailVerificationData {
  email: string;
  name: string;
  verificationToken: string;
  baseUrl: string;
}

export class EmailService {
  static generateVerificationToken(): string {
    return randomBytes(32).toString('hex');
  }

  static async sendVerificationEmail(data: EmailVerificationData): Promise<boolean> {
    try {
      const verificationUrl = `${data.baseUrl}/verify-email?token=${data.verificationToken}&email=${encodeURIComponent(data.email)}`;
      
      await client.sendEmail({
        From: 'noreply@cognavi.com', // Replace with your verified domain
        To: data.email,
        Subject: 'Verify Your Email - Cognavi Student Profile',
        HtmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #2563eb; margin: 0;">Cognavi</h1>
              <p style="color: #6b7280; font-size: 14px;">Student Profile Platform</p>
            </div>
            
            <div style="background: #f8fafc; padding: 30px; border-radius: 8px; margin: 20px 0;">
              <h2 style="color: #1f2937; margin-bottom: 20px;">Verify Your Email Address</h2>
              
              <p style="color: #4b5563; margin-bottom: 20px;">
                Hi ${data.name},
              </p>
              
              <p style="color: #4b5563; margin-bottom: 25px;">
                Thank you for creating your student profile with Cognavi! To complete your registration 
                and secure your profile, please verify your email address by clicking the button below.
              </p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${verificationUrl}" 
                   style="background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; 
                          border-radius: 6px; font-weight: 600; display: inline-block;">
                  Verify Email Address
                </a>
              </div>
              
              <p style="color: #6b7280; font-size: 14px; margin-top: 25px;">
                If the button doesn't work, copy and paste this link into your browser:
                <br>
                <a href="${verificationUrl}" style="color: #2563eb; word-break: break-all;">
                  ${verificationUrl}
                </a>
              </p>
              
              <div style="border-top: 1px solid #e5e7eb; margin-top: 30px; padding-top: 20px;">
                <p style="color: #6b7280; font-size: 12px; margin: 0;">
                  This verification link will expire in 24 hours. If you didn't create this account, 
                  please ignore this email.
                </p>
              </div>
            </div>
            
            <div style="text-align: center; margin-top: 30px; color: #9ca3af; font-size: 12px;">
              <p>© 2025 Cognavi. All rights reserved.</p>
            </div>
          </div>
        `,
        TextBody: `
          Hi ${data.name},
          
          Thank you for creating your student profile with Cognavi! 
          
          To complete your registration and secure your profile, please verify your email address by visiting:
          ${verificationUrl}
          
          This verification link will expire in 24 hours.
          
          If you didn't create this account, please ignore this email.
          
          © 2025 Cognavi. All rights reserved.
        `
      });

      return true;
    } catch (error) {
      console.error('Error sending verification email:', error);
      return false;
    }
  }

  static async sendNewLoginCode(email: string, name: string, loginCode: string): Promise<boolean> {
    try {
      await client.sendEmail({
        From: 'noreply@cognavi.com',
        To: email,
        Subject: 'Your New Cognavi Login Code',
        HtmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #2563eb; margin: 0;">Cognavi</h1>
              <p style="color: #6b7280; font-size: 14px;">Student Profile Platform</p>
            </div>
            
            <div style="background: #f9fafb; padding: 30px; border-radius: 8px; margin: 20px 0;">
              <h2 style="color: #1f2937; margin-bottom: 20px;">🔐 Your New Login Code</h2>
              
              <p style="color: #4b5563; margin-bottom: 20px;">
                Hi ${name},
              </p>
              
              <p style="color: #4b5563; margin-bottom: 20px;">
                You requested a new login code for your Cognavi account. Here it is:
              </p>
              
              <div style="background: #2563eb; color: white; padding: 20px; border-radius: 6px; text-align: center; margin: 25px 0;">
                <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; margin-bottom: 10px;">
                  ${loginCode}
                </div>
                <p style="font-size: 14px; margin: 0; opacity: 0.9;">
                  Use this 4-digit code to log in to your account
                </p>
              </div>
              
              <p style="color: #6b7280; font-size: 14px; margin-top: 25px;">
                For security reasons, this code will work until you generate a new one or after your next successful login.
              </p>
              
              <div style="border-top: 1px solid #e5e7eb; margin-top: 30px; padding-top: 20px;">
                <p style="color: #6b7280; font-size: 12px; margin: 0;">
                  If you didn't request this code, please ignore this email or contact support if you have concerns.
                </p>
              </div>
            </div>
            
            <div style="text-align: center; margin-top: 30px; color: #9ca3af; font-size: 12px;">
              <p>© 2025 Cognavi. All rights reserved.</p>
            </div>
          </div>
        `,
        TextBody: `
          Hi ${name},
          
          You requested a new login code for your Cognavi account.
          
          Your login code is: ${loginCode}
          
          Use this 4-digit code to log in to your account.
          
          For security reasons, this code will work until you generate a new one or after your next successful login.
          
          If you didn't request this code, please ignore this email.
          
          © 2025 Cognavi. All rights reserved.
        `
      });

      return true;
    } catch (error) {
      console.error('Error sending login code email:', error);
      return false;
    }
  }

  static async sendWelcomeEmail(email: string, name: string): Promise<boolean> {
    try {
      await client.sendEmail({
        From: 'noreply@cognavi.com', // Replace with your verified domain
        To: email,
        Subject: 'Welcome to Cognavi - Your Profile is Verified!',
        HtmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #2563eb; margin: 0;">Cognavi</h1>
              <p style="color: #6b7280; font-size: 14px;">Student Profile Platform</p>
            </div>
            
            <div style="background: #f0fdf4; padding: 30px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #22c55e;">
              <h2 style="color: #15803d; margin-bottom: 20px;">🎉 Welcome to Cognavi!</h2>
              
              <p style="color: #166534; margin-bottom: 20px;">
                Hi ${name},
              </p>
              
              <p style="color: #166534; margin-bottom: 20px;">
                Congratulations! Your email has been successfully verified and your Cognavi student profile is now active.
              </p>
              
              <p style="color: #166534; margin-bottom: 25px;">
                You can now complete your profile by adding your skills, projects, and preferences to help 
                connect with internship opportunities that match your interests.
              </p>
              
              <div style="background: #dcfce7; padding: 20px; border-radius: 6px; margin: 20px 0;">
                <h3 style="color: #15803d; margin-top: 0;">Next Steps:</h3>
                <ul style="color: #166534; margin: 0; padding-left: 20px;">
                  <li>Complete your profile with skills and projects</li>
                  <li>Set your internship preferences</li>
                  <li>Upload your resume</li>
                  <li>Wait for opportunities to be matched to your profile</li>
                </ul>
              </div>
            </div>
            
            <div style="text-align: center; margin-top: 30px; color: #9ca3af; font-size: 12px;">
              <p>© 2025 Cognavi. All rights reserved.</p>
            </div>
          </div>
        `,
        TextBody: `
          Hi ${name},
          
          Congratulations! Your email has been successfully verified and your Cognavi student profile is now active.
          
          You can now complete your profile by adding your skills, projects, and preferences to help 
          connect with internship opportunities that match your interests.
          
          Next Steps:
          - Complete your profile with skills and projects
          - Set your internship preferences  
          - Upload your resume
          - Wait for opportunities to be matched to your profile
          
          © 2025 Cognavi. All rights reserved.
        `
      });

      return true;
    } catch (error) {
      console.error('Error sending welcome email:', error);
      return false;
    }
  }
}