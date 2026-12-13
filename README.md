# HR Management System with Payroll

ASP.NET Core Web API, PostgreSQL and React (Vite). Two user types: Admin and HR.

## Features
- Login with JWT and role-based access
- Employees: add, search, edit, deactivate
- Attendance by date
- Leave requests with approve and reject
- Payroll: generate, adjust, approve, mark paid
- Dashboard (5 stat cards, 3 graphs, summary table) and reports

## Roles
| Action | Admin | HR |
|---|---|---|
| Create HR accounts (API only) | Yes | No |
| Employees, attendance, leave | Yes | Yes |
| Generate and edit draft payroll | Yes | Yes |
| Approve / mark payroll paid | Yes | No |
| Dashboard and reports | Yes | Yes |

## Project structure
```
hr-system/
├── README.md
├── STEP-1.md
├── backend/
│   └── HrApi/
│       ├── Controllers/
│       │   ├── AttendanceController.cs
│       │   ├── AuthController.cs
│       │   ├── DashboardController.cs
│       │   ├── EmployeesController.cs
│       │   ├── LeaveRequestsController.cs
│       │   ├── PayrollController.cs
│       │   └── ReportsController.cs
│       ├── Data/
│       │   ├── AppDbContext.cs
│       │   └── SeedData.cs
│       ├── Migrations/
│       │   ├── <timestamp>_InitialCreate.cs
│       │   ├── <timestamp>_InitialCreate.Designer.cs
│       │   └── AppDbContextModelSnapshot.cs
│       ├── Models/
│       │   └── Models.cs
│       ├── Properties/
│       │   └── launchSettings.json
│       ├── appsettings.json
│       ├── appsettings.Development.json
│       ├── HrApi.csproj
│       └── Program.cs
└── frontend/
    ├── public/
    ├── src/
    │   ├── components/
    │   │   ├── applayout.jsx
    │   │   ├── navbar.jsx
    │   │   └── sidebar.jsx
    │   ├── pages/
    │   │   ├── attendance.jsx
    │   │   ├── dashboard.jsx
    │   │   ├── employees.jsx
    │   │   ├── leaverequests.jsx
    │   │   ├── login.jsx
    │   │   ├── payroll.jsx
    │   │   └── reports.jsx
    │   ├── services/
    │   │   └── api.js
    │   ├── styles/
    │   │   └── main.css
    │   └── main.jsx
    ├── index.html
    ├── package.json
    ├── package-lock.json
    └── vite.config.js
```
Build folders (`bin/`, `obj/`, `node_modules/`) and other template files are left out.

## Requirements
.NET SDK (this project targets net11.0), PostgreSQL, Node.js LTS, and the `dotnet-ef` tool.

## Setup
Backend, from `backend/HrApi`:
```powershell
dotnet user-secrets set 'ConnectionStrings:Default' 'Host=localhost;Port=5432;Database=hrdb;Username=postgres;Password=YOUR_DB_PASSWORD'
dotnet user-secrets set 'Jwt:Key' 'a-long-random-string-of-at-least-32-characters'
dotnet user-secrets set 'Seed:AdminPassword' 'CHOOSE_A_PASSWORD'
dotnet ef database update
dotnet run --urls http://localhost:5080
```
Frontend, from `frontend`, in a second window:
```powershell
npm install
npm run dev
```
Open http://localhost:5173.

## Sample data
**This deletes all data in the database.** Stop the API, then from `backend/HrApi`:
```powershell
dotnet run -- --seed
```
It adds 21 employees, with attendance, leave and payroll from six months back to today. It works only in Development.

| User | Email | Password |
|---|---|---|
| Admin | admin@hr.local | your `Seed:AdminPassword` |
| HR | hr@hr.local | your `Seed:AdminPassword` |

## API
| Route | Methods |
|---|---|
| `/api/auth/login`, `/api/auth/hr-users` | POST |
| `/api/employees`, `/api/employees/{id}` | GET, POST, PUT, DELETE |
| `/api/attendance` | GET, POST |
| `/api/leave-requests`, `/{id}/status` | GET, POST, PUT |
| `/api/payroll`, `/generate`, `/{id}`, `/{id}/status` | GET, POST, PUT, DELETE |
| `/api/dashboard`, `/api/reports` | GET |

## Limitations
- Kenyan statutory deductions (PAYE, SHIF, NSSF, Housing Levy) are not calculated.
- Not ready for production: no HTTPS setup, login rate limiting or audit log.
