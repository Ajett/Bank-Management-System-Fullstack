# Ajeet Bank — Full-Stack Digital Core Banking & AI Assistant

An industry-level full-stack **Bank Management System** evolved from a console Java/JDBC application into a modern enterprise digital banking platform featuring **Spring Boot 3.4**, **Spring Data JPA / Hibernate**, **MySQL (`Student_db`)**, **Spring Security (JWT + BCrypt)**, **ReactJS**, **Tailwind CSS**, **Dark Mode**, **UPI & QR Payments**, **Fraud Alerts**, and an **AI Banking Assistant**.

---

## Tech Stack Used

### Backend
- **Java 21** (Maven Wrapper `./mvnw.cmd`, Maven 3.9.9)
- **Spring Boot 3.4.5** (`spring-boot-starter-web`, `data-jpa`, `security`, `validation`, `@EnableScheduling`)
- **Hibernate / Spring Data JPA** with Pessimistic Row Locking (`@Lock(LockModeType.PESSIMISTIC_WRITE)`)
- **MySQL 8.0** (`mysql-connector-j`) using `Student_db`
- **JWT Authentication (`jjwt` 0.12.6)** + **BCrypt** password & 4-digit PIN hashing
- **Project Lombok 1.18.38** (`@Getter`, `@Setter`, `@Builder`, `@RequiredArgsConstructor`, `@Slf4j`)
- **OpenPDF 2.0.3** for downloadable PDF Account Statements
- **Springdoc OpenAPI / Swagger UI 2.8.6** (`/swagger-ui.html`)
- **JUnit 5 + Mockito** for automated backend unit testing

### Frontend
- **React 18** + **Vite** + **React Router DOM 7**
- **Tailwind CSS 3.4** (`darkMode: 'class'` persistent Dark/Light theme + `Plus Jakarta Sans` typography)
- **Axios** (with JWT interceptor & automatic session handling)
- **Recharts** (Bar, Pie & Donut charts for cashflow, liquidity, and spending categories)
- **qrcode.react** (Scannable UPI QR code generation)
- **Lucide React** icons + custom vector SVG **Ajeet Bank Logo** & favicon

### DevOps & Containerization
- **Docker** (multi-stage backend & Nginx frontend Dockerfiles)
- **Docker Compose** (`mysql:8.0` + `backend` + `frontend` Nginx reverse proxy)

---

## Key Features

### 1. Public Banking Website (`/`)
- Authentic commercial bank landing page with **custom SVG Bank Logo**, **Light / Dark Mode toggle**, **3-Slide Hero Auto-Carousel**, **Continuous Auto-Sliding Live Rates Ticker & Product Marquee**, **Interactive Feature Tabs**, **Account Plans**, **Interactive EMI Calculator** (with Principal vs. Interest bar), **Customer Testimonials Slider**, and multi-column footer.

### 2. Security, Auth & Fraud Protection
- **Stateless JWT Auth** with Role-Based Access (`ADMIN`, `CUSTOMER`) and Show/Hide password toggle.
- **3-Strike PIN Lock**: 3 consecutive wrong 4-digit PIN attempts lock the account PIN for 15 minutes (Admin can unlock via **Unlock PIN**).
- **High-Value Transfer OTP**: Transfers of **₹25,000+** require a single-use **6-digit OTP** (`OtpService`).
- **Real-Time Fraud / Anomaly Detection**: High-value outflows (**≥ ₹50,000** or **≥ 80%** of daily limit) are automatically flagged for Admin review & instant account freeze.
- **Self-Service e-KYC & Branch KYC**: Customers can complete **Instant e-KYC** or submit for Branch Manager review under **Profile & Security**; Admins can Verify or Reject KYC.
- **Login Activity History & Audit Logs**: Tracks login timestamps/IPs and all sensitive banking actions.

### 3. Customer NetBanking Portal
- **Overview Dashboard**: Show/Hide balance privacy toggle, 4 live KPI cards, Cashflow & Spending Category charts, horizontal **Accounts Card Slider** (copy Account No & UPI ID), and sliding **Bank Highlights Banner**.
- **Transfer, UPI & Auto-Pay**:
  - **Account Transfers** (deadlock-free deterministic account locking + daily limit enforcement + spend categories)
  - **UPI & QR Pay** (auto-assigned `@ajeetbank` UPI ID, live recipient verification, and scannable `QRCodeSVG`)
  - **Saved Beneficiaries** (Add/Delete payees with 1-click fill)
  - **Auto-Pay Standing Instructions** (Weekly/Monthly automated transfers via `@Scheduled`)
- **Deposit / Withdraw** with printable **Official Receipt Modal**.
- **Statements**: Filter by Account, Spend Category, and Date Range; export **PDF** or **CSV** statements.
- **Loans & EMI**: Interactive Range-Slider EMI Calculator, Loan Application (`HOME`, `EDUCATION`, `VEHICLE`, `PERSONAL`), and PIN-verified EMI payments.
- **Investments (FD & RD)**: Book quarterly compounded **Fixed Deposits** (up to 7.25% p.a.) and monthly **Recurring Deposits** (up to 7.10% p.a.) with maturity estimates and redemption.
- **Virtual Debit Cards**: Auto-issued VISA/RuPay cards with Show/Hide number, Freeze/Unblock toggle, and instant new card issuance.
- **Notifications & Support Requests**: Live header **Notification Bell** with unread count + **Service Tickets** (Cheque Book requests, Disputes, Address updates).

### 4. Admin / Bank Manager Portal
- **Analytics Dashboard**: Bank liquidity, customer & KYC counts, loan portfolio, fraud alerts, **Credit Monthly Interest** engine, and **Execute Due Auto-Pay / RD** trigger.
- **Customers & KYC**, **Bank Accounts** (Open, Freeze/Unfreeze, Close, Unlock PIN), **Loan Approvals** (Approve & auto-disburse / Reject), **Fraud Alerts** desk, **Support Desk**, **Bank-Wide Ledger**, and **Compliance Audit Logs**.

### 5. AI Banking Assistant (`AiChatbotWidget`)
- Supports **English & Hinglish** queries with live `Student_db` context:
  - Live account balances, UPI IDs, and **exact remaining daily transfer limits**
  - **Spending insights** (total inflows vs. outflows & top categories)
  - Recent transactions, loan status, FD/RD status, cards, and support tickets
  - Live **EMI & FD maturity calculators**
  - Clickable **1-click navigation pills** inside bot replies
- Works **out-of-the-box with zero API key**, and optionally connects to **Google Gemini** (`GEMINI_API_KEY`) or **OpenAI** (`OPENAI_API_KEY`).

---

## Project Structure

```text
bank-management-fullstack/
├── backend/
│   ├── src/main/java/com/ajeetbank/backend/
│   │   ├── config/         # DataInitializer (idempotent sample seeding & UPI backfill)
│   │   ├── controller/     # AuthController, BankingController, AdminController, ChatbotController, HealthController
│   │   ├── dto/            # Request/Response Java records with Jakarta Validation
│   │   ├── entity/         # 15 JPA entities mapped to MySQL Student_db
│   │   ├── enums/          # Role, KycStatus, AccountType, AccountStatus, TransactionType, LoanType, LoanStatus, FdStatus, CardStatus
│   │   ├── exception/      # Custom exceptions & GlobalExceptionHandler
│   │   ├── repository/     # Spring Data JPA repositories & pessimistic locks
│   │   ├── security/       # SecurityConfig, JwtService, JwtAuthFilter, CustomUserDetailsService
│   │   └── service/        # Core banking, OTP, notifications, PDF/CSV statements, scheduler & AI chatbot
│   ├── src/test/java/      # JUnit 5 + Mockito unit tests (BankManagementUnitTests)
│   ├── Dockerfile
│   └── pom.xml
├── frontend/
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── api/            # Axios client & API modules
│   │   ├── components/     # BankLogo, Layout, ThemeToggle, TransferHub, WealthAndSupport, ReceiptModal, AiChatbotWidget
│   │   ├── context/        # AuthContext, ThemeContext (Dark Mode)
│   │   └── pages/          # HomePage, AuthPage, CustomerPortal, AdminPortal
│   ├── Dockerfile
│   └── nginx.conf
├── database/
│   └── schema_reference.sql
├── docker-compose.yml
└── start-backend.ps1
```

---

## Setup & Run Instructions

### Option A: Run Locally (Windows PowerShell)

1. **Configure MySQL (`Student_db`):**
   Create `backend/src/main/resources/application-local.properties` *(gitignored)* with your MySQL credentials:
   ```properties
   spring.datasource.username=root
   spring.datasource.password=YOUR_MYSQL_PASSWORD
   ```
   *(Or pass `-DbPassword` to `start-backend.ps1` / set `DB_PASSWORD` env var.)*

2. **Start the Spring Boot Backend:**
   ```powershell
   .\start-backend.ps1 -DbUsername root -DbPassword "YOUR_MYSQL_PASSWORD"
   ```
   - API Base: `http://localhost:8081`
   - Swagger UI: `http://localhost:8081/swagger-ui.html`

3. **Start the React + Tailwind Frontend:**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   - Web App: `http://localhost:5173`

4. **Run Backend Unit Tests:**
   ```powershell
   cd backend
   .\mvnw.cmd test
   ```

### Option B: Run / Deploy with Docker Compose (Local or VPS)
```bash
cp .env.example .env
# Edit .env to set a strong DB_PASSWORD, JWT_SECRET, and CORS_ALLOWED_ORIGINS (e.g., http://YOUR_VPS_IP or https://yourdomain.com)
docker compose up -d --build
```
- Frontend (Nginx): `http://localhost` (or `http://YOUR_VPS_IP`)
- Backend API (proxied via `/api`): `http://localhost/api/health` (host port `127.0.0.1:8081`)
- MySQL 8.0 (`Student_db`): bound internally & to `127.0.0.1:3306` for security

---

## Seeded Demo Accounts (Created Automatically on Empty DB)
| Role | Email / Username | Password | Account PIN |
| :--- | :--- | :--- | :--- |
| **Admin Manager** | `admin@ajeetbank.com` | `Admin@123` | - |
| **Customer 1** | `rahul@ajeetbank.com` | `Rahul@123` | `1234` |
| **Customer 2** | `priya@ajeetbank.com` | `Priya@123` | `4321` |
