E-Office Repository Technical Report
This report provides a comprehensive technical overview of the E-Office repository, detailing its architecture, technology stack, database schema, module structure, and key features.

1. Project Overview
E-Office is a digital command center and workflow management application designed for institutional and government office automation (specifically tailored for judicial/court registry workflows). It replaces physical paper files with electronic files, tracks physical folder movements, manages official drafting, enables digital signatures (DSC), and provides robust audit logging.

2. Technology Stack
Frontend
Framework: React (v18.3) with Vite (v5.4)
Language: TypeScript
Styling: Tailwind CSS (v3.4), PostCSS, Autoprefixer
Icons: Lucide React
Text Editor: React Quill (for official drafting)
Routing: React Router DOM (v6.2)
HTTP Client: Axios
Backend
Framework: NestJS (v11.0)
Language: TypeScript
Database ORM: Prisma ORM (v6.19)
Database: PostgreSQL
Authentication: Passport.js (JWT Strategy), Bcrypt.js
PDF Manipulation: pdf-lib (for page counting and signature verification)
3. Architecture & Code Structure
Backend Modules (backend/src/)
The backend is structured as a modular NestJS application:

auth: Handles user registration, JWT token generation, and route guards (auth.guard.ts).
rbac: Role-Based Access Control, managing permissions (e.g., CREATE_FILE, FORWARD_FILE, DIGITAL_SIGN).
users: User profile management and directory.
files: Core electronic file lifecycle (Creation, Update, Forwarding, Approvals, Status tracking).
documents: Electronic document storage, mimetype checks, and page count extraction.
drafts: Official drafting, version control, and conversion of drafts into official file records.
registry: Tracks physical folder movements between different sections or offices.
signature: Cryptographic signing simulation (USB Class 3 DSC tokens) and signature verification.
dashboard: Provides aggregated metrics, command center analytics, and universal search.
audit: Automated audit trail logging for all critical system actions.
Frontend Pages (frontend/src/pages/)
The frontend contains several key views:

DashboardPage.tsx: The main command center displaying personalized metrics, bottlenecks, and activity feeds.
FileListPage.tsx: Repository of files with advanced search and filters.
FileCreationPage.tsx: Form to register new files, upload initial documents, and select Registry Nature (Running vs. Disposal).
FileDetailPage.tsx: A tabbed view containing:
Overview: Custodian info, metadata, and signature verification panel.
Notings/Remarks: Timeline of official notes appended to the file.
Drafting: Live HTML editor (React Quill) to collaborate on drafts.
Documents: Document list, page range bookmarking, and viewer.
Registry: Tracking of physical folders associated with the file.
Traceability: Audit logs for the file's lifecycle.
4. Database Schema (backend/prisma/schema.prisma)
Below is a simplified diagram of the primary database relations:

Mermaid diagram
Key Models & Enums
File: Represents the electronic file.
fileNumber: Unique registration number (e.g., WP/123/2026).
nature: RUNNING (active case) or DISPOSAL (decided case).
status: CREATED, UNDER_REVIEW, FORWARDED, SIGNED, CLOSED, REJECTED, HELD.
RegistryFolder: Represents the physical folder corresponding to a file.
currentLocation: Where the physical folder is located (e.g., Record Section).
Document: The PDF/file attachment.
documentType: NOTE_SHEET, CORRESPONDENCE, DRAFT, ANNEXURE, ORDER, MINUTES, etc.
Signature: Tracks cryptographic digital signatures (DSC/eSign) applied to documents.
Remark: Note-sheet entries (Notings) that form the permanent record of decisions.
5. Key Workflows
1. File Lifecycle
Mermaid diagram
2. Physical Registry Tracking
Physical folders can be registered against any electronic file. Using the Registry Module, users can dispatch a folder to another section. The system logs the fromSection, toSection, the receiving officer, and the timestamp, ensuring 100% traceability of physical assets.
