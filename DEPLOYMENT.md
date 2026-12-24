# Adverai Careers – Deployment Guide

## 1. Technology Stack

- Frontend: Next.js 16, React 19, TypeScript, Tailwind CSS
- Backend: Node.js (Next.js API routes)
- Database: MySQL 8.0+ / MariaDB 10.6+
- Email: Nodemailer (SMTP)
- Resume Processing: PDF and DOCX

**Note:** PHP is not used or required. The application runs on Node.js.

## 2. Hosting Requirements

The application supports:

- **cPanel Shared Hosting:** Requires Node.js Selector / Setup Node.js App.
- **VPS / Cloud Server:** Supported with Node.js and MySQL.

Required server environment:

- Node.js 20.9+ (Node.js 22 recommended).
- MySQL 8.0+ or MariaDB 10.6+.
- Outbound SMTP access on port 587 or 465.
- Persistent writable storage for uploaded resumes.
- pnpm 12.3.4 for local installation and build.

## 3. Environment Variables

Configure these in `.env` locally or in cPanel Node.js App settings.

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_NAME=your_database_name
DB_SSL=false

HR_EMAIL=hr@adverai.com
HR_PASSWORD=your_secure_password

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=hr@adverai.com
SMTP_PASS=your_gmail_app_password
SMTP_FROM=Adverai Careers <hr@adverai.com>

RESUME_STORAGE_DIR=/home/cpuser/adverai-resumes
```

Replace example values with actual server credentials. Never commit `.env` files to GitHub.

## 4. Build the Application

Run these commands from the project root:

corepack enable
corepack prepare pnpm@12.3.4 --activate
pnpm install
pnpm build

## 5. Prepare Deployment ZIP

rm -rf deploy && mkdir deploy
cp -R .next/standalone/. deploy/
mkdir -p deploy/.next
cp -R .next/static deploy/.next/static
cp -R public deploy/public

cd deploy
zip -r ../adverai-careers.zip .
cd ..

Upload `adverai-careers.zip` to cPanel.

## 6. cPanel Deployment Steps

1. Create a MySQL database and user in cPanel.
2. Grant the database user All Privileges.
3. Import the database SQL files through phpMyAdmin if required.
4. Create an application directory outside `public_html`.
5. Upload and extract the deployment ZIP.
6. Create a separate persistent folder for uploaded resumes.
7. Open **Setup Node.js App** in cPanel.
8. Create the application with these settings:

| Setting          | Value           |
| ---------------- | --------------- |
| Node.js Version  | 20.9+ / 22      |
| Application Mode | Production      |
| Application Root | adverai-careers |
| Startup File     | server.js       |

9. Configure the environment variables.
10. Restart the Node.js application.

The standalone build already includes production dependencies.

## 7. Deployment Verification

Test the following URLs:

- Careers page: `https://your-domain.com/`
- HR login: `https://your-domain.com/hr/login`

Verify HR login, job creation, candidate applications, resume uploads, database storage and SMTP email delivery.

## 8. Important Notes

- PHP and PHP extensions are not required.
- cPanel must support Node.js applications.
- The MySQL database must be accessible from the hosting server. Your local Mac MySQL database cannot be used directly.
- Resume storage must be persistent and writable.
- Some hosting providers block outbound SMTP connections. Confirm SMTP access before deployment.
- Keep resume storage outside the application directory to preserve uploaded files during updates.

**Conclusion:** The Adverai Careers application can be deployed on cPanel shared hosting with Node.js support, compatible MySQL/MariaDB, SMTP access and persistent file storage. PHP-only shared hosting is not supported.
