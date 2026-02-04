# 📧 Email Automation System

A production-ready email automation system that sends scheduled emails to HR contacts from an Excel file, complete with a modern React dashboard for tracking.

## ✨ Features

- **Automated Scheduling**: Sends 10 emails per day at 10:14 AM IST using node-cron
- **Excel Import**: Reads HR contacts from Excel files (.xlsx, .xls)
- **Email Tracking**: Tracks pending, sent, and failed emails with full history
- **Resume Attachment**: Automatically attaches your resume PDF to every email
- **Custom Templates**: Configurable email templates with variable substitution
- **Modern Dashboard**: Real-time React dashboard with auto-refresh
- **Idempotent Scheduler**: Safe to restart - won't resend emails
- **SQLite Database**: Simple, file-based, reliable storage

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Email Automation System                       │
├─────────────────────────────────────────────────────────────────┤
│  Frontend (React + Vite + Tailwind)                             │
│  ├── Dashboard: Today's status, metrics                         │
│  ├── Queue View: Upcoming companies                             │
│  ├── History: Sent emails log                                   │
│  └── Settings: Manual controls                                  │
├─────────────────────────────────────────────────────────────────┤
│  Backend (Node.js + Express)                                    │
│  ├── REST API: Status, queue, history endpoints                 │
│  ├── Scheduler: node-cron (10:14 AM IST daily)                 │
│  ├── Mailer: Nodemailer + Gmail SMTP                           │
│  └── Excel Loader: Parse & sync to DB                          │
├─────────────────────────────────────────────────────────────────┤
│  Database (SQLite)                                              │
│  └── recipients table with status tracking                      │
└─────────────────────────────────────────────────────────────────┘
```

## 📁 Project Structure

```
email-automation/
├── backend/
│   ├── config/
│   │   └── database.js       # SQLite setup and schema
│   ├── routes/
│   │   └── api.js            # REST API endpoints
│   ├── scripts/
│   │   ├── initDb.js         # Database initialization
│   │   └── loadExcel.js      # Excel loading script
│   ├── templates/
│   │   └── email_template.html
│   ├── server.js             # Express server
│   ├── scheduler.js          # Cron job handler
│   ├── mailer.js             # Nodemailer configuration
│   ├── excelLoader.js        # Excel parsing
│   ├── database.db           # SQLite database (auto-created)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── StatCard.jsx
│   │   │   └── SchedulerInfo.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Queue.jsx
│   │   │   ├── History.jsx
│   │   │   └── Settings.jsx
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
├── assets/
│   └── resume.pdf            # Your resume (add this!)
├── data/
│   └── hr_contacts.xlsx      # HR contacts Excel file
├── .env                      # Configuration (edit this!)
├── .env.example              # Example configuration
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- Gmail account with 2FA enabled
- Gmail App Password (see below)

### Step 1: Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### Step 2: Configure Environment

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` with your details:
   ```env
   EMAIL_USER=your.email@gmail.com
   EMAIL_PASS=your-16-char-app-password
   SENDER_NAME=Your Full Name
   SENDER_PHONE=+91-XXXXXXXXXX
   ```

### Step 3: Generate Gmail App Password

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Enable 2-Factor Authentication if not already enabled
3. Go to [App Passwords](https://myaccount.google.com/apppasswords)
4. Select "Mail" and "Windows Computer" (or your device)
5. Click "Generate" and copy the 16-character password
6. Paste it as `EMAIL_PASS` in your `.env` file

### Step 4: Add Your Files

1. **Resume**: Place your resume at `assets/resume.pdf`

2. **Excel File**: Create `data/hr_contacts.xlsx` with these columns:
   | Name | Email | Title | Company |
   |------|-------|-------|---------|
   | John Doe | john@company.com | HR Manager | Tech Corp |
   | Jane Smith | jane@startup.io | Recruiter | StartupXYZ |

### Step 5: Initialize Database & Load Contacts

```bash
cd backend

# Initialize database
npm run init-db

# Load Excel contacts
npm run load-excel
```

### Step 6: Start the System

```bash
# Terminal 1: Start backend
cd backend
npm start

# Terminal 2: Start frontend
cd frontend
npm run dev
```

### Step 7: Access Dashboard

Open http://localhost:5173 in your browser

## 📊 Excel File Format

Your Excel file should have these columns (case-insensitive, flexible naming):

| Column | Required | Description | Accepted Names |
|--------|----------|-------------|----------------|
| Name | Yes | HR contact name | name, hr name, contact, person |
| Email | Yes | Email address | email, e-mail, mail |
| Title | No | Job position | title, position, designation, role |
| Company | Yes | Company name | company, organization, org, firm |

### Example:

| Name | Email | Title | Company |
|------|-------|-------|---------|
| Priya Sharma | priya@infosys.com | HR Manager | Infosys |
| Rahul Verma | rahul@wipro.com | Technical Recruiter | Wipro |
| Anita Patel | anita@tcs.com | Talent Acquisition | TCS |

## ✉️ Customizing Email Template

Edit `backend/templates/email_template.html` to customize your email content.

### Available Variables:

| Variable | Description |
|----------|-------------|
| `{{name}}` | HR contact name |
| `{{email}}` | HR email address |
| `{{title}}` | Job position |
| `{{company}}` | Company name |
| `{{senderName}}` | Your name (from .env) |
| `{{senderEmail}}` | Your email (from .env) |
| `{{senderPhone}}` | Your phone (from .env) |

### Example Template:

```html
Subject: Application for {{title}} Position at {{company}}

<html>
<body>
  <p>Dear {{name}},</p>
  <p>I am writing to express my interest in the <strong>{{title}}</strong> 
     position at <strong>{{company}}</strong>.</p>
  <p>Please find my resume attached.</p>
  <p>Best regards,<br>{{senderName}}</p>
</body>
</html>
```

## ⏰ How Scheduling Works

1. **Daily Trigger**: The scheduler runs at 10:14 AM IST every day
2. **Batch Selection**: Fetches next 10 pending recipients (ordered by ID)
3. **Sequential Sending**: Sends emails one-by-one with 5-second delays
4. **Status Updates**: Each email marked as 'sent' or 'failed' immediately
5. **Idempotency**: Won't resend if today's batch is already complete
6. **Resume Safe**: Server restart won't cause duplicate sends

### Cron Schedule Format

The default schedule `14 10 * * *` means:
- Minute: 14
- Hour: 10 (10 AM)
- Day of month: * (every day)
- Month: * (every month)
- Day of week: * (every day)

To change the schedule, edit `CRON_SCHEDULE` in `.env`:
```env
# Examples:
CRON_SCHEDULE=0 9 * * *     # 9:00 AM daily
CRON_SCHEDULE=30 14 * * 1-5 # 2:30 PM weekdays only
CRON_SCHEDULE=0 10,16 * * * # 10 AM and 4 PM daily
```

## 🔧 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/status` | Dashboard metrics |
| GET | `/api/queue?limit=20` | Pending queue |
| GET | `/api/history?page=1&limit=20` | Sent emails history |
| GET | `/api/recipients?status=pending` | All recipients |
| GET | `/api/daily-logs` | Daily batch logs |
| POST | `/api/load-excel` | Reload Excel file |
| POST | `/api/trigger-batch` | Manual batch trigger |
| POST | `/api/reset-failed` | Reset failed to pending |
| POST | `/api/verify-smtp` | Test SMTP connection |
| GET | `/api/health` | Health check |

## 🛡️ Security Notes

1. **Never commit `.env`** - Add to `.gitignore`
2. **Use App Passwords** - Never use your main Gmail password
3. **Environment variables** - All sensitive data in `.env`
4. **Rate limiting** - 5-second delay between emails prevents spam flags

## 🐛 Troubleshooting

### "SMTP Connection Failed"
- Verify Gmail App Password is correct
- Ensure 2FA is enabled on Google account
- Check if "Less secure apps" is not blocking

### "Excel file not found"
- Place file at `data/hr_contacts.xlsx`
- Check file path in `.env`

### "No emails sending"
- Check if there are pending recipients
- Verify scheduler time and timezone
- Check server logs for errors

### "Emails going to spam"
- Increase `EMAIL_DELAY_MS` to 10000 (10 seconds)
- Improve email content (avoid spam words)
- Use professional sender name

## 📝 Database Schema

### recipients table
```sql
CREATE TABLE recipients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  title TEXT,
  company TEXT NOT NULL,
  status TEXT DEFAULT 'pending',  -- pending | sent | failed
  sent_at DATETIME,
  day_number INTEGER,
  error_message TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### email_logs table
```sql
CREATE TABLE email_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day_number INTEGER NOT NULL,
  scheduled_count INTEGER DEFAULT 0,
  sent_count INTEGER DEFAULT 0,
  failed_count INTEGER DEFAULT 0,
  started_at DATETIME,
  completed_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 📄 License

MIT License - feel free to use and modify!

---

Built with ❤️ using Node.js, React, and Tailwind CSS
