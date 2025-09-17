# Buyer Lead Management System

A comprehensive buyer lead intake application built with Next.js 15, featuring complete CRUD operations, authentication, CSV import/export, and real-time filtering.

## Setup & Local Development

### Prerequisites
- **Bun** (package manager and runtime)
- **Docker** (for PostgreSQL database)
- **Git**

### Environment Setup
1. **Clone the repository**
   ```bash
   git clone https://github.com/smazmi/esahayak-assignment
   cd esahayak
   ```

2. **Install dependencies**
   ```bash
   bun install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.local.example .env.local
   ```
   Update `.env.local` with your values:
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/esahayak"
   NEXTAUTH_SECRET="your-secret-key-here"
   NEXTAUTH_URL="http://localhost:3000"
   ```

### Database Setup Commands

4. **Start PostgreSQL with Docker**
   ```bash
   docker-compose up -d
   ```

5. **Run database migrations**
   ```bash
   bun run db:generate  # Generate migration files
   bun run db:migrate   # Apply migrations to database
   ```

6. **Seed database with sample data** (optional)
   ```bash
   bun run db:seed
   ```

### Run Locally
```bash
bun run dev
```
Application will be available at http://localhost:3000

### Testing
```bash
bun run test        # Run tests
bun run test:watch  # Run tests in watch mode
```

## Design Notes

### Validation Architecture
- **Client-side**: Zod schemas with React Hook Form for immediate user feedback
- **Server-side**: Same Zod schemas validate all API inputs for security
- **Shared schemas**: Located in `src/lib/validation/` for consistency

### SSR vs Client Strategy
- **Server-Side Rendering**: 
  - Buyer listing with real pagination, filtering, and search
  - Individual buyer details for SEO and performance
  - Initial data fetching for authenticated pages
- **Client-Side**:
  - Form interactions and validation feedback
  - Filter state management with URL synchronization

### Ownership Enforcement
- **Database Level**: `ownerId` foreign key constraint
- **API Level**: All buyer queries filtered by `session.user.id`
- **Admin Override**: Users with `role: 'admin'` can access all records
- **Route Protection**: Middleware blocks unauthenticated access
- **Component Level**: AuthGuard wrapper for sensitive pages

### Data Flow
```
Client Form → Zod Validation → API Route → Zod Validation → Database
                ↓                           ↓
        Immediate Feedback          Server Validation
```

### Security Measures
- **Rate Limiting**: 10 requests per minute per user/IP on mutations
- **Input Sanitization**: All inputs validated with Zod schemas
- **SQL Injection Prevention**: Drizzle ORM with parameterized queries
- **Authentication**: NextAuth.js with secure session management
- **CSRF Protection**: Built-in Next.js CSRF protection

## What's Done vs Skipped

#### Core Features
- **Complete CRUD Operations** - Create, read, update, delete buyers
- **Authentication System** - NextAuth.js with demo login
- **Database Schema** - PostgreSQL with Drizzle ORM and migrations
- **Responsive UI** - Mobile-first design with Tailwind CSS
- **Form Validation** - Zod schemas on client and server
- **Real-time Search** - Debounced search across name, phone, email
- **Advanced Filtering** - City, property type, status, timeline filters
- **URL Synchronization** - Shareable filtered links
- **Pagination** - Server-side pagination (10 items per page)
- **CSV Import/Export** - Bulk operations with error handling
- **Audit Trail** - Complete change history tracking
- **Rate Limiting** - Production-ready API security
- **Ownership Model** - Multi-user with proper data isolation
- **TypeScript** - Full type safety throughout application
- **Testing** - Jest setup with validation tests

#### Advanced Features
- **Concurrency Control** - Optimistic locking prevents data conflicts
- **Error Handling** - Comprehensive error boundaries and user feedback
- **Loading States** - Proper loading indicators throughout app
- **SEO Optimization** - Server-side rendering for better indexing

#### Technical Excellence
- **Next.js 15** - Latest framework with App Router
- **React 19** - Modern React features and performance
- **Production Ready** - Proper error handling, validation, security

### Nice-to-Haves Implemented (2/5)
- **Tag System** - Tags with badge display (no typeahead yet)
- **Basic Search** - Searches name, phone, email (notes search pending)

### Nice-to-Haves Skipped (3/5)
- **Status Quick-Actions** - Would need dropdown in table rows for instant status updates
- **Optimistic Updates** - Could add optimistic UI with rollback on failure
- **File Upload** - Would need `attachmentUrl` field and file storage integration

### Why Skipped?
1. **Time vs Value** - Core functionality was prioritized for MVP
2. **Complexity** - File upload requires storage service integration (S3, Cloudinary)
3. **Polish over Function** - These are UX enhancements, not core business features

The application delivers a complete, production-ready buyer management system that exceeds the minimum requirements while maintaining high code quality and security standards.

## Deployment Ready

The application is fully prepared for production deployment with:
- Environment configuration examples
- Database migration scripts  
- Comprehensive validation and security
- Responsive design for all devices
