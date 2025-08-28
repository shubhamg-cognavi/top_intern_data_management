# Overview

Cognavi is a comprehensive web application designed to help students in Goa and across India secure jobs and internships. The platform features a dual interface: a public-facing student profile builder where invited students create detailed profiles, and a secure admin dashboard for the Cognavi team to review and manage applications. The application serves as a bridge between students and potential employers by collecting comprehensive student information including personal details, skills, projects, and availability preferences.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client-side application is built with React and TypeScript, utilizing a component-based architecture with the following key design decisions:

- **UI Framework**: Uses shadcn/ui components built on Radix UI primitives for consistent, accessible design
- **Styling**: Tailwind CSS with custom CSS variables for theming and responsive design
- **Routing**: Wouter for lightweight client-side routing with three main routes (student form, admin login, admin dashboard)
- **State Management**: React hooks for local component state, TanStack React Query for server state management
- **Form Handling**: Multi-step form wizard for student profile creation with local state management

## Backend Architecture
The server-side application follows a REST API pattern with Express.js:

- **Framework**: Express.js with TypeScript for type safety
- **Authentication**: JWT-based authentication for admin users with bcrypt password hashing
- **File Handling**: Multer middleware for resume PDF uploads with 5MB size limits
- **API Structure**: RESTful endpoints for student operations and admin management
- **Error Handling**: Centralized error handling middleware with proper HTTP status codes

## Data Storage Solutions
The application uses a PostgreSQL database with Drizzle ORM:

- **Database**: PostgreSQL with Neon serverless database hosting
- **ORM**: Drizzle ORM for type-safe database operations and schema management
- **Schema Design**: Two main entities - students (comprehensive profile data) and admins (authentication)
- **Data Types**: JSONB fields for flexible storage of arrays (skills, projects, preferred roles)
- **Migrations**: Drizzle Kit for database schema migrations and management

## Authentication and Authorization
Simple role-based authentication system:

- **Admin Authentication**: JWT tokens with localStorage persistence
- **Password Security**: bcrypt hashing with salt rounds for admin passwords
- **Session Management**: Token-based sessions with Authorization header verification
- **Access Control**: Protected admin routes with middleware verification

## File Management
Basic file upload and storage system:

- **Upload Handling**: Multer for multipart form data processing
- **File Validation**: PDF-only restriction for resume uploads
- **Storage**: Local filesystem storage in uploads directory
- **Size Limits**: 5MB maximum file size enforcement

# External Dependencies

## Core Framework Dependencies
- **@neondatabase/serverless**: Neon PostgreSQL serverless database client
- **drizzle-orm**: Type-safe ORM with PostgreSQL dialect support
- **express**: Web application framework for Node.js backend
- **react**: Frontend UI library with TypeScript support
- **vite**: Build tool and development server

## UI and Styling Dependencies
- **@radix-ui/***: Comprehensive collection of accessible UI primitives
- **tailwindcss**: Utility-first CSS framework for styling
- **class-variance-authority**: Utility for creating variant-based component APIs
- **clsx**: Conditional className utility

## Authentication and Security
- **bcryptjs**: Password hashing library for secure admin authentication
- **jsonwebtoken**: JWT implementation for token-based authentication

## Development and Build Tools
- **typescript**: Static type checking for both frontend and backend
- **tsx**: TypeScript execution environment for development
- **esbuild**: Fast JavaScript bundler for production builds

## File Handling
- **multer**: Middleware for handling multipart/form-data for file uploads

## State Management
- **@tanstack/react-query**: Server state management and caching library
- **wouter**: Lightweight client-side routing library