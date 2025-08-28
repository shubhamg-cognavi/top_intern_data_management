import { db } from "./db";
import { admins } from "@shared/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

export async function seedAdmin() {
  try {
    // Check if admin already exists
    const existingAdmin = await db.select().from(admins).where(eq(admins.email, "admin@cognavi.com"));
    
    if (existingAdmin.length > 0) {
      console.log("Admin user already exists");
      return;
    }

    // Create default admin user
    const hashedPassword = await bcrypt.hash("admin123", 10);
    
    await db.insert(admins).values({
      email: "admin@cognavi.com",
      password: hashedPassword,
      name: "Cognavi Admin"
    });

    console.log("Default admin user created:");
    console.log("Email: admin@cognavi.com");
    console.log("Password: admin123");
    console.log("Please change the password after first login");
    
  } catch (error) {
    console.error("Error seeding admin:", error);
  }
}

// Run seed if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedAdmin().then(() => process.exit(0));
}
