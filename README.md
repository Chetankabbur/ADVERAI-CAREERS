# Adverai Careers Portal

A job application portal built using Next.js, React, TypeScript, Node.js, and MySQL.

## 1. Features

- View available job openings.
- Apply for jobs with PDF/DOCX resume uploads.
- Automatically extract candidate details from resumes.
- Store applications in MySQL.
- Send confirmation emails to candidates.
- Send application notifications to HR.
- HR login and dashboard.
- Manage job positions and applications.
- Search and update application status.

## 2. Tech Stack

| Technology   | Purpose              |
| ------------ | -------------------- |
| Next.js      | Frontend and Backend |
| React        | User Interface       |
| TypeScript   | Programming Language |
| Tailwind CSS | Styling              |
| Node.js      | Server Runtime       |
| MySQL        | Database             |
| Nodemailer   | Email Notifications  |
| unpdf        | PDF Parsing          |
| mammoth      | DOCX Parsing         |

## 3. Requirements

- Node.js 20.9+
- MySQL 8.0+ or compatible MariaDB
- pnpm 12.3.4
- SMTP account for email notifications

## 4. Installation

```bash
git clone <repository-url>
cd adverai-careers
pnpm install
```

## 5. Environment Configuration

Create a `.env.local` file in the project root.

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=adverai_db

HR_EMAIL=your_hr_email
HR_PASSWORD=your_hr_password

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email
SMTP_PASS=your_app_password
```

## 6. Database Setup

Create the database:

```sql
CREATE DATABASE adverai_db;
```

Run the migration:

```bash
pnpm db:migrate
```

## 7. Run Locally

```bash
pnpm dev
```

- **Careers Portal:** http://localhost:3000
- **HR Login:** http://localhost:3000/hr/login

## 8. Production Build

```bash
pnpm build
pnpm start
```

## 9. Website Structure

```text
adverai-careers/
├── app/
│   ├── page.tsx
│   ├── layout.tsx
│   ├── globals.css
│   ├── hr/
│   │   ├── login/
│   │   └── dashboard/
│   └── api/
│       ├── hr/
│       ├── positions/
│       ├── resume/
│       └── applications/
├── components/
│   ├── jobs/
│   ├── hr/
│   └── ui/
├── lib/
│   ├── mysql.ts
│   ├── hr/
│   ├── positions.ts
│   ├── applications.ts
│   ├── resumes.ts
│   └── email.ts
├── data/
├── scripts/
├── storage/
│   └── resumes/
├── public/
├── DEPLOYMENT.md
├── .env.example
├── .env.local
├── next.config.mjs
├── package.json
├── pnpm-lock.yaml
└── README.md
```

## 10. Folder Description

- **app/** – Website pages and API routes.
- **components/** – Reusable UI components.
- **lib/** – Database, authentication and business logic.
- **data/** – SQL database schemas.
- **scripts/** – Database setup and migration scripts.
- **storage/** – Uploaded candidate resumes.
- **public/** – Static images and icons.
- **DEPLOYMENT.md/** – Deployment details

## 11. Database Tables

- `careers_applications`
- `job_positions`
- `hr_users`
- `hr_sessions`
- `job_applications`

## 12. Deployment

Refer to [DEPLOYMENT.md](./DEPLOYMENT.md) for:

- cPanel deployment steps.
- Server requirements.
- Environment configuration.
- Database setup.
