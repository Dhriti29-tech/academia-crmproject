# Academia CRM

A premium, full-stack B2B Customer Relationship Management (CRM) platform designed for managing academic institutions, student pipelines, and sales team velocity. The app features a Kanban board, automated AI-assisted lead scoring, task management, and an interactive intelligence analytics dashboard.

---

## Technical Stack

### Frontend
- **Core**: React 19, React Router DOM (v6)
- **State Management**: Zustand
- **Data Fetching**: TanStack React Query (v5)
- **Styling**: Tailwind CSS (v4)
- **Charts & Indicators**: Recharts, React Circular Progressbar
- **Icons & Alerts**: Lucide React, React Hot Toast
- **Build Tool**: Vite

### Backend & Queue
- **Core**: Node.js, Express.js
- **Database**: PostgreSQL (via Sequelize ORM)
- **Background Worker**: BullMQ (via Redis)
- **Outreach Orchestrator**: LLM-guided lead analyzer & scoring agent

---

## Prerequisites

Ensure you have the following installed on your system before proceeding:
- **Node.js**: `v18.x` or higher
- **NPM**: `v9.x` or higher
- **PostgreSQL**: `v14` or higher (running database instance)
- **Redis**: Running instance (port `6379`, required for BullMQ background scoring)

---

## Step-by-Step Setup Instructions

1. **Clone the Repository and Install Root Workspace Runner**:
   ```bash
   # From project root, install all dependencies in root, client, and server
   npm run install:all
   ```

2. **Database Setup**:
   - Create a PostgreSQL database named `academia_crm`.

3. **Configure Environment Variables**:
   - Create a `.env` file under the `/server` directory using the template:
     ```bash
     cp server/.env.example server/.env
     ```
   - Populate variables with your database connection strings, JWT secret, and API keys.
   - Create a `.env` file under the `/client` directory (or use default proxy fallback):
     ```bash
     cp client/.env.example client/.env
     ```

---

## Environment Variables

### Server Configuration (`/server/.env`)

| Variable | Description | Default Value / Example |
| :--- | :--- | :--- |
| `PORT` | The port Express backend runs on | `5000` |
| `DATABASE_URL` | PostgreSQL connection string | `postgres://user:pwd@localhost:5432/academia_crm` |
| `JWT_SECRET` | Secret key used to sign JWT authorization tokens | `your_super_secret_jwt_key` |
| `REDIS_URL` | Redis URL for BullMQ queue manager | `redis://127.0.0.1:6379` |
| `ANTHROPIC_API_KEY` | Anthropic Claude API Key for lead scoring | `sk-ant-api03-...` |
| `SENDGRID_API_KEY` | SendGrid Mail API Key for CRM outreach alerts | `SG.outreach-...` |

### Client Configuration (`/client/.env`)

| Variable | Description | Default Value |
| :--- | :--- | :--- |
| `VITE_API_URL` | Base API target URL for frontend network queries | `/api` |

---

## Running in Development

To start both the backend server and the frontend client concurrently, run the following command from the root folder:

```bash
npm run dev
```

This triggers `concurrently` to run:
- **Server**: [http://localhost:5000](http://localhost:5000)
- **Client**: [http://localhost:5173](http://localhost:5173) (Proxies `/api` to the backend port `5000`)

---

## API Endpoints Reference

### Authentication Routing (`/api/auth`)

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/register` | Register a new Sales Agent or Admin user | No |
| `POST` | `/login` | Authenticate credentials and receive JWT | No |
| `GET` | `/me` | Get the logged-in agent profile | Yes (JWT) |
| `GET` | `/users` | Get all system users/agents (for assignments) | Yes (JWT) |

### Leads/Institutions Routing (`/api/leads`)

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Retrieve leads (paginated/filtered) | Yes (JWT) |
| `GET` | `/stats` | Calculate aggregate KPIs (deals, rates, statuses) | Yes (JWT) |
| `GET` | `/:id` | Get detailed record for specific institution | Yes (JWT) |
| `POST` | `/` | Register new institution lead (triggers AI Worker) | Yes (JWT) |
| `PUT` | `/:id` | Update institution attributes or status | Yes (JWT) |
| `DELETE`| `/:id` | Soft-delete institution record | Yes (Admin only) |
| `POST` | `/:id/regenerate-ai` | Trigger manual AI score recalculation | Yes (JWT) |

### Pipeline Tasks Routing (`/api/tasks`)

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/?institutionId=x` | Fetch scheduled tasks for an institution | Yes (JWT) |
| `POST` | `/` | Schedule a task (assigned to user) | Yes (JWT) |
| `PUT` | `/:id` | Complete/update task status or details | Yes (JWT) |

### Interactions Timeline Routing (`/api/interactions`)

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/?institutionId=x` | Retrieve historical logs for an institution | Yes (JWT) |
| `POST` | `/` | Log a new email, phone call, or meeting note | Yes (JWT) |
