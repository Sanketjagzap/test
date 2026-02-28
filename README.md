<p align="center">
  <img src="frontend/public/vanwa.png" alt="Vanavya HRMS" width="120" />
</p>

<h1 align="center">🏢 Vanavya HRMS</h1>

<p align="center">
  <strong>Complete Human Resource Management System for Indian Businesses</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18.2-61DAFB?style=for-the-badge&logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white" />
  <img src="https://img.shields.io/badge/MongoDB-7.0-47A248?style=for-the-badge&logo=mongodb&logoColor=white" />
  <img src="https://img.shields.io/badge/Tailwind-3.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" />
</p>

---

A production-ready HRMS ERP solution with employee management, attendance tracking, leave management, and India-compliant payroll processing.

## ✨ Features

### 👥 Employee Management
- Complete employee lifecycle management
- Personal, professional, and document management
- Department and designation tracking
- Employee status (Active, Probation, On-Notice, Exited)
- Auto-generated employee codes

### ⏰ Attendance Management
- Daily check-in/check-out
- Late marking with configurable grace period
- Overtime tracking
- Work from home support
- Monthly attendance reports

### 🌴 Leave Management
- Multiple leave types (Casual, Sick, Earned, Unpaid)
- Leave balance tracking
- Multi-level approval workflow
- Leave carry forward & encashment
- Maternity & Paternity leave

### 💰 Payroll Management
- Automatic salary calculation
- India-compliant deductions:
  - **PF** (Provident Fund) - 12%
  - **ESI** (Employee State Insurance) - 0.75%/3.25%
  - **PT** (Professional Tax)
  - **TDS** (Tax Deducted at Source)
- Allowances: HRA, DA, Medical, Conveyance
- Payslip generation

### 📊 Reports & Analytics
- Employee reports with filters
- Attendance summary
- Leave utilization
- Payroll reports
- Department-wise analysis
- Attrition reports
- Statutory compliance reports

### ⚙️ Settings & Configuration
- Organization details
- Attendance policies
- Leave policies
- Payroll configuration
- Holiday calendar management
- Notification settings

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|------------|---------|
| React 18 | UI Library |
| Vite | Build tool |
| Tailwind CSS 3 | Styling |
| Recharts | Charts & Analytics |
| React Router 6 | Navigation |
| Axios | HTTP Client |
| React Hot Toast | Notifications |
| React Icons | Icon library |

### Backend
| Technology | Purpose |
|------------|---------|
| Node.js 18+ | Runtime |
| Express.js | Web framework |
| MongoDB | Database |
| Mongoose | ODM |
| JWT | Authentication |
| bcryptjs | Password hashing |

## 📁 Project Structure

```
Vanavya-ERP/
├── frontend/                 # React frontend
│   ├── public/
│   │   └── vanwa.png        # Logo
│   ├── src/
│   │   ├── components/      # Reusable components
│   │   │   ├── Layout.jsx
│   │   │   └── Modal.jsx
│   │   ├── context/         # React context
│   │   │   └── AuthContext.jsx
│   │   ├── pages/           # Page components
│   │   │   ├── Login.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Employees.jsx
│   │   │   ├── Attendance.jsx
│   │   │   ├── Leave.jsx
│   │   │   ├── Payroll.jsx
│   │   │   ├── Reports.jsx
│   │   │   └── Settings.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── backend/                  # Node.js backend
│   ├── config/
│   │   └── db.js            # Database connection
│   ├── controllers/         # Route handlers
│   │   ├── authController.js
│   │   ├── employeeController.js
│   │   ├── departmentController.js
│   │   ├── attendanceController.js
│   │   ├── leaveController.js
│   │   ├── payrollController.js
│   │   ├── reportsController.js
│   │   └── settingsController.js
│   ├── middleware/
│   │   └── auth.js          # JWT & RBAC
│   ├── models/              # Mongoose schemas
│   │   ├── User.js
│   │   ├── Employee.js
│   │   ├── Department.js
│   │   ├── Attendance.js
│   │   ├── Leave.js
│   │   ├── Payroll.js
│   │   └── Settings.js
│   ├── routes/              # API routes
│   ├── server.js            # Entry point
│   ├── seed.js              # Database seeder
│   └── package.json
│
├── docker-compose.yml       # Docker compose config
├── Dockerfile               # Production Dockerfile
├── package.json             # Root package.json
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB 7+
- npm or yarn

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/vanavya/hrms.git
cd vanavya-hrms

# 2. Install all dependencies
npm run install:all

# 3. Configure environment
cp backend/.env.example backend/.env
# Edit backend/.env with your MongoDB URI and JWT secret

# 4. Seed the database (optional)
npm run seed

# 5. Start development servers
npm run dev
```

The app will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

### Default Login Credentials
After seeding:
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@vanavya.com | admin123 |
| HR | hr@vanavya.com | hr123 |
| Employee | employee@vanavya.com | emp123 |

## 🐳 Docker Deployment

```bash
# Production deployment
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 📡 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | User login |
| GET | `/api/auth/me` | Get current user |

### Employees
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/employees` | List all employees |
| GET | `/api/employees/:id` | Get employee by ID |
| POST | `/api/employees` | Create employee |
| PUT | `/api/employees/:id` | Update employee |
| DELETE | `/api/employees/:id` | Delete employee |
| GET | `/api/employees/stats` | Get employee statistics |

### Attendance
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/attendance/check-in` | Clock in |
| POST | `/api/attendance/check-out` | Clock out |
| GET | `/api/attendance/today` | Today's attendance |
| GET | `/api/attendance/monthly` | Monthly report |

### Leave
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/leaves` | Apply for leave |
| GET | `/api/leaves` | List leaves |
| PUT | `/api/leaves/:id/approve` | Approve leave |
| PUT | `/api/leaves/:id/reject` | Reject leave |

### Payroll
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/payroll/generate` | Generate payroll |
| GET | `/api/payroll` | List payroll records |
| GET | `/api/payroll/:id/payslip` | Get payslip |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reports/employees` | Employee report |
| GET | `/api/reports/attendance` | Attendance report |
| GET | `/api/reports/payroll` | Payroll report |
| GET | `/api/reports/statutory` | Statutory report |

## 🔐 Role-Based Access Control (RBAC)

| Role | Permissions |
|------|-------------|
| **Admin** | Full access to all modules |
| **HR** | Manage employees, attendance, leaves, payroll |
| **Manager** | View team, approve leaves |
| **Employee** | Self-service (own attendance, leaves) |

## 🏗️ Production Build

```bash
# Build frontend
cd frontend && npm run build

# Start production server
cd ../backend
NODE_ENV=production npm start
```

## 🇮🇳 Indian Compliance

| Type | Rate | Details |
|------|------|---------|
| **PF** | 12% | Employee PF @ 12%, Employer PF @ 12% |
| **ESI** | 0.75%/3.25% | Employee @ 0.75%, Employer @ 3.25% |
| **PT** | Variable | Professional Tax as per state rules |
| **TDS** | Slab-based | Tax Deducted at Source |
| **Gratuity** | As applicable | As per Payment of Gratuity Act |

## 🔧 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 5000 |
| `NODE_ENV` | Environment | development |
| `MONGO_URI` | MongoDB connection string | mongodb://localhost:27017/vanavya_hrms |
| `JWT_SECRET` | JWT signing key | (required) |
| `FRONTEND_URL` | Frontend URL for CORS | http://localhost:3000 |

## 📈 Performance Features

- ✅ Code Splitting (Vendor & Charts separated)
- ✅ Lazy Loading for routes
- ✅ API Response Caching
- ✅ Gzip Compression
- ✅ Minified Production Build
- ✅ Optimized Docker Image

## 🛡️ Security

- ✅ JWT-based authentication
- ✅ Password hashing (bcrypt)
- ✅ CORS protection
- ✅ Input validation
- ✅ XSS protection
- ✅ Rate limiting ready

## 📄 License

MIT License - see [LICENSE](LICENSE) file

## 👨‍💻 Author

**Vanavya Technologies Pvt Ltd**

---

<p align="center">Made with ❤️ in India</p>
