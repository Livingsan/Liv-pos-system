# LivPOS: Intelligent Point of Sale & Inventory Management System

A full-stack Point of Sale (POS) and Enterprise Inventory Management System built with React, TypeScript, Java Spring Boot, and MongoDB. SmartPOS combines retail operations, multi-branch inventory management, financial analytics, and locally hosted AI demand forecasting through Ollama and Mistral.

## Preview

![LivPOS Dashboard](docs/images/dashboard%20analytics.png)

> **Note:** LivPOS includes a locally hosted AI demand forecasting engine. Sales and inventory data are processed through Ollama without requiring external cloud AI APIs.

---

## Features

### 🛒 Point of Sale & Checkout

- **Flexible Product Sales:** Support piece-based products and fractional quantities for weight- and volume-based items, including Kg, Gram, Litre, and ml.
- **Dynamic Cart Management:** Calculate taxes, discounts, totals, and customer change during checkout.
- **Digital Receipts:** Generate digital receipts for completed transactions.
- **Barcode & Product Search:** Find products through barcode input or live catalog search.

### 🧠 AI-Powered Demand Forecasting

- **Local AI Inference:** Run demand forecasting through Ollama using the Mistral model.
- **Privacy-First Processing:** Keep sales and inventory data within the local infrastructure during AI processing.
- **Automated Reorder Recommendations:** Classify products as `CRITICAL REORDER`, `MODERATE REORDER`, or `HEALTHY`.
- **Historical Sales Analysis:** Use 7-day and 30-day transaction history to evaluate product demand and stock requirements.
- **User-Controlled Analysis:** Start and stop forecasting runs through dedicated execution controls.

### 📦 Inventory & Multi-Branch Management

- **Centralized Product Catalog:** Manage SKUs, barcodes, cost prices, selling prices, minimum stock levels, and supplier information.
- **Multi-Branch Stock Allocation:** Track inventory quantities across individual store branches.
- **Inter-Branch Stock Transfers:** Manage inventory movement between warehouses and retail branches.
- **Stock Monitoring:** Maintain visibility into product availability and replenishment requirements.

### 👥 Customer Relationship Management

- **Customer Profiles:** Maintain customer contact details, purchase frequency, total spending, and loyalty points.
- **Customer Lookup:** Access customer information during checkout.
- **Loyalty Rewards:** Automatically award loyalty points during eligible transactions.

### 📊 Financial Reporting & Analytics

- **Sales Analytics:** Monitor 7-day and 30-day revenue trends, best-selling products, and profit margins.
- **Expense Management:** Record operational expenses such as rent, electricity, maintenance, and salaries.
- **Refunds & Returns:** Process returns with reason codes and corresponding inventory adjustments.
- **Purchase Orders:** Manage supplier replenishment orders and track delivery statuses.

### 🔐 Security & Access Control

- **JWT Authentication:** Secure application sessions using signed JSON Web Tokens.
- **Role-Based Access Control:** Apply permissions for `ROLE_ADMIN`, `ROLE_MANAGER`, and `ROLE_CASHIER`.
- **BCrypt Password Hashing:** Protect stored user credentials using BCrypt.
- **Configurable CORS:** Manage allowed frontend origins across development and deployment environments.

---

## Screenshots

### Dashboard & Analytics

![LivPOS Dashboard Analytics](docs/images/dashboard%20analytics.png)

### Accounting & Financial Management

![LivPOS Accounting Financials](docs/images/accounting%20financials.png)

### Point of Sale & Checkout

![LivPOS Checkout](docs/images/checkout.png)

### Inventory Management

![LivPOS Inventory Management](docs/images/inventory%20management.png)

### Main Dashboard Overview

![LivPOS Main Dashboard Overview](docs/images/dashboard.png)

### System Interface & POS Overview

![LivPOS System Interface & POS Overview](docs/images/Screenshot1.png)

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, TypeScript, Vite |
| **Frontend Routing & API** | React Router v7, Axios |
| **UI & Icons** | Lucide Icons, Custom Glassmorphism CSS |
| **Backend** | Java 21+, Spring Boot |
| **Security** | Spring Security, JWT, BCrypt |
| **Data Access** | Spring Data MongoDB |
| **Database** | MongoDB |
| **AI Runtime & Model** | Ollama, Mistral 7B Instruct (`mistral:latest`) |
| **Build & Dependency Management** | Maven, npm |

---

## Architecture

LivPOS follows a **full-stack client-server architecture** with a React frontend, Spring Boot REST API, MongoDB persistence, and a locally hosted AI inference service.

```text
┌──────────────────────────────────────────────┐
│               BROWSER                       │
│             React + TypeScript              │
│                                              │
│  POS | Inventory | Customers | Reports      │
│  Accounting | User Management | Analytics   │
└──────────────────────┬───────────────────────┘
                       │
                 Axios REST API
                       │
                       ▼
┌──────────────────────────────────────────────┐
│             SPRING BOOT BACKEND              │
│                                              │
│  REST Controllers                            │
│       ↓                                      │
│  Business Services                           │
│       ↓                                      │
│  Spring Security & JWT                       │
│       ↓                                      │
│  Spring Data MongoDB                         │
└──────────────────────┬───────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────┐
│                  MONGODB                     │
│                                              │
│  Products | Users | Orders | Inventory       │
│  Customers | Expenses | Purchase Orders      │
└──────────────────────────────────────────────┘

                       │
                       ▼
┌──────────────────────────────────────────────┐
│             LOCAL AI SERVICE                 │
│                                              │
│               Ollama                         │
│             Mistral 7B                       │
│                                              │
│       AI Demand Forecasting                  │
│       Stock Reorder Recommendations          │
└──────────────────────────────────────────────┘
```

---

## Getting Started

### Prerequisites

Install the following software before running the application:

- [Java JDK 21+](https://www.oracle.com/java/technologies/downloads/)
- [Node.js 18+](https://nodejs.org/) and npm
- [MongoDB Community Server 6+](https://www.mongodb.com/try/download/community)
- [Ollama](https://ollama.com/) (required for AI demand forecasting)

---

### Installation

**1. Clone the Repository**

```bash
git clone https://github.com/Livingsan/Liv-pos-system.git
cd Liv-pos-system
```

**2. Configure Environment Variables**

The environment templates are references; Spring Boot does not load `.env` files automatically.
Set the required backend variables in the terminal that starts the backend. Generate a unique
Base64-encoded JWT secret (at least 32 bytes) and set `SEED_DEMO_DATA=true` only when you want
sample users and inventory in a local development database.

Windows PowerShell:

```powershell
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$bytes = New-Object byte[] 32
$rng.GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
$rng.Dispose()
$env:SEED_DEMO_DATA = "false"
```

macOS / Linux:

```bash
export JWT_SECRET="$(openssl rand -base64 32)"
export SEED_DEMO_DATA=false
```

Set any other backend variables (for example `MONGODB_URI`) in the same process environment
when you need to override the documented defaults. For the frontend, copy `frontend/.env.example`
to `frontend/.env` only if you need to override the API URL; Vite loads that file.

> Keep actual `.env` files private. Never commit database credentials, JWT secrets, or other sensitive configuration values.

**3. Set Up the Local AI Service**

Start the Ollama service:

```bash
ollama serve
```

In another terminal, download the required model:

```bash
ollama pull mistral:latest
```

**4. Start the Backend**

Make sure MongoDB is running locally.

Navigate to the backend directory:

```bash
cd backend
```

Run the Spring Boot application using the Maven Wrapper:

Windows PowerShell:

```powershell
.\mvnw.cmd spring-boot:run
```

macOS / Linux:

```bash
./mvnw spring-boot:run
```

The backend runs on:

`http://localhost:8080`

**5. Start the Frontend**

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the application in your browser:

**Frontend:** `http://localhost:5173`

---

## Default Development Credentials

When enabled (`SEED_DEMO_DATA=true`), the `DatabaseSeeder` initializes the following sample accounts for local development and testing:

| Role | Email | Password |
|---|---|---|
| **Administrator** | `admin@smartpos.com` | `admin123` |
| **Store Manager** | `manager@smartpos.com` | `manager123` |
| **Cashier** | `cashier@smartpos.com` | `cashier123` |

**Access permissions:**

- **Administrator:** Access to all modules, AI predictions, and user management.
- **Store Manager:** Inventory, reports, purchase orders, expenses, and customer management.
- **Cashier:** POS checkout, order processing, and customer lookup.

> **Production Security:** Demo seeding is disabled by default (`smartpos.seed-demo-data=false`). In production, create administrative users through secure provisioning and never enable demo accounts. Existing account passwords are protected and never overwritten.

---

## Environment Configuration

The following environment variables are used to configure the application.

| Variable | Default / Example | Description |
|---|---|---|
| `PORT` | `8080` | Backend HTTP server port |
| `MONGODB_URI` | `mongodb://localhost:27017/smartpos` | MongoDB connection URI |
| `MONGODB_DATABASE` | `smartpos` | Active database name |
| `JWT_SECRET` | Required (Base64-encoded, min 256 bits) | Secret key used to sign JWT tokens |
| `JWT_EXPIRATION_MS` | `86400000` | JWT validity duration in milliseconds |
| `OLLAMA_URL` | `http://localhost:11434` | Local Ollama API endpoint |
| `OLLAMA_MODEL` | `mistral:latest` | AI model identifier |
| `OLLAMA_TIMEOUT_MS` | `600000` | AI inference timeout in milliseconds |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Allowed frontend origins |
| `SEED_DEMO_DATA` | `false` (in production) / `true` (in local `.env`) | Enables/disables automatic demo seeding on startup |
| `VITE_API_BASE_URL` | `http://localhost:8080/api` | Frontend API base URL |

---

## Testing & Building

### Backend Compilation & Tests

Run the following commands from the backend directory:

```bash
./mvnw clean test
./mvnw clean package
```

On Windows PowerShell:

```powershell
.\mvnw.cmd clean test
.\mvnw.cmd clean package
```

### Frontend Production Build

Run from the frontend directory:

```bash
npm run build
```

The production frontend assets are generated in:

`frontend/dist/`

---

## Security Best Practices

- **JWT Secret:** Use a strong, Base64-encoded random secret (minimum 256 bits) for JWT signing (`openssl rand -base64 32`).
- **MongoDB Authentication:** Configure authenticated database access when using a production MongoDB instance.
- **CORS Restrictions:** Allow only trusted frontend origins in `CORS_ALLOWED_ORIGINS`.
- **Environment Isolation:** Keep sensitive configuration in environment variables and exclude local `.env` files from version control.
- **Default Credentials:** Replace development account passwords before production use.

---

## License & Disclaimer

This project is developed for **learning, development, and demonstration purposes**.

---

## Author

**Livingsan**
