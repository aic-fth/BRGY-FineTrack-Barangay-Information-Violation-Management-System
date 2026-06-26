# BRGY-FineTrack: Barangay Information & Violation Management System

## Overview
BRGY-FineTrack is a full-stack web application designed for barangay (local government) administration. It provides a secure portal for document requests, violation tracking, fines/payments, and a KPI dashboard. 

The application is built with a focus on **visual excellence and user experience**, utilizing a modern aesthetic with glassmorphism, dynamic animations, and responsive design.

## Tech Stack
### Frontend
- **Framework:** React 18 with Vite
- **Styling:** Tailwind CSS (featuring custom glassmorphism and modern UI components)
- **Animations:** Framer Motion (page transitions and micro-animations)
- **Icons:** Lucide React
- **Routing & Networking:** React Router DOM v6, Axios

### Backend
- **Server:** Node.js with Express.js
- **Database ORM:** Sequelize ORM
- **Authentication:** JWT (JSON Web Tokens) with Role-Based Access Control
- **Database:** MySQL

## Prerequisites
1. **Node.js:** v18 or higher
2. **MySQL:** Installed and running locally
   - Create a database named `brgy_finetrack`

## Environment Setup
Create a `.env` file in the `backend/` directory with the following variables:
```env
DB_HOST=localhost
DB_USER=root
DB_PASS=
DB_NAME=brgy_finetrack
JWT_SECRET=your_jwt_secret_key
PORT=5002
```
*(Leave `DB_PASS` empty if your local root user has no password, otherwise set it accordingly).*

## Installation & Running Locally

1. **Backend Setup:**
   ```bash
   cd backend
   npm install
   npm run db:migrate  # Syncs Sequelize models with MySQL
   npm run db:seed     # Populates the database with sample data
   npm run dev         # Starts the server with nodemon on http://localhost:5002
   ```

2. **Frontend Setup:**
   ```bash
   cd frontend
   npm install
   npm run dev         # Starts the Vite development server on http://localhost:5173
   ```
   *Note: The frontend proxies `/api` requests to the backend automatically via `vite.config.js`.*

## Roles & Features
- **Resident:** Register, request official documents, and view personal violations and fines ledger.
- **Tanod (Staff):** Record and report new community violations.
- **Captain (Admin):** Approve and manage violations, view high-level KPIs, and oversee community requests.

## Project Structure
```text
├── frontend/     # React SPA with modern UI components and routing
├── backend/      # Express REST API, Sequelize models, and authentication logic
├── TODO.md       # Development progress tracker
└── README.md     # Project documentation
```

## Testing & Verification
- Register and login with different roles to test access control.
- Perform CRUD operations on violations and document requests.
- Verify role guards (e.g., ensure a Tanod cannot access the Captain's dashboard).

## Deployment (Production)
- **Backend:** Use PM2 to manage the Node process. Deploy to platforms like Railway, Render, or a VPS.
- **Frontend:** Build the frontend (`npm run build`) and deploy the static files to Vercel, Netlify, or similar CDNs.
