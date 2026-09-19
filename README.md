# SmartPOS - Intelligent Point of Sale & Inventory Management System

[![Java](https://img.shields.io/badge/Java-21-orange.svg)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.x%20%2F%204.x-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Database-green.svg)](https://www.mongodb.com/)
[![Ollama](https://img.shields.io/badge/Ollama-Mistral--7B-purple.svg)](https://ollama.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A modern, full-stack Point of Sale (POS) and Enterprise Inventory Management System equipped with an on-premise, privacy-first **AI Demand Forecasting Engine** powered by local **Ollama & Mistral-7B**.

---

## 🌟 Key Features

### 🛒 Point of Sale & Checkout
- **Unit & Weight/Volume Products**: Seamless checkout for piece-based goods and fractional weighable items (`Kg`, `Gram`, `Litre`, `ml`).
- **Dynamic Cart Management**: Real-time tax, discount, total calculation, change computing, and instant digital receipt generation.
- **Barcode & Code Search**: Fast product discovery via barcode scanner input or live catalog search.

### 🧠 On-Premise AI Demand Prediction
- **100% Local Neural Inference**: Leverages local **Ollama** running `mistral:latest` (Mistral-7B-Instruct).
- **Zero Cloud API Costs & Complete Privacy**: Proprietary sales velocities and stock levels never leave your local infrastructure.
- **Automated Reorder Recommendations**: Categorizes products into `CRITICAL REORDER`, `MODERATE REORDER`, or `HEALTHY` based on 7-day and 30-day historical transaction velocities.
- **User-Controlled Analysis**: Start and stop real-time inference runs with dedicated execution controls.

### 📦 Inventory & Multi-Branch Management
- **Centralized Product Catalog**: Manage SKUs, barcodes, cost prices, selling prices, minimum stock buffers, and supplier links.
- **Multi-Branch Stock Allocation**: Track and manage stock quantities across individual store branches (`Colombo`, `Negombo`, `Kandy`, etc.).
- **Inter-Branch Stock Transfers**: Track inventory movement from warehouse to retail branches.

### 👥 CRM & Customer Loyalty
- **Customer Profiles**: Record customer contact details, order frequency, total spending, and accumulated loyalty points.
- **Automated Loyalty Points**: Reward repeat customers directly during checkout.

### 📊 Financial Reporting & Analytics
- **Sales Analytics**: 7-day and 30-day revenue trends, best-selling items, and profit margin analysis.
- **Expense Tracking**: Manage operational expenditures (Rent, Electricity, Maintenance, Salaries).
- **Refunds & Returns**: Process customer returns with reason codes and automated inventory adjustments.
- **Purchase Orders (PO)**: Manage supplier replenishment orders and track delivery statuses.

### 🔐 Security & Access Control
- **Stateless JWT Authentication**: Secure, token-based user sessions with configurable expiration.
- **Role-Based Access Control (RBAC)**: Enforced permission boundaries for `ROLE_ADMIN`, `ROLE_MANAGER`, and `ROLE_CASHIER`.
- **BCrypt Password Hashing**: Industry-standard cryptographic credential storage.
- **Configurable CORS**: Dynamic cross-origin configuration for multi-environment deployments.

---

## 🛠 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, React Router v7, Axios, Lucide Icons, Modern Glassmorphism CSS |
| **Backend** | Java 21, Spring Boot, Spring Security, Spring Data MongoDB, JJWT, Maven, Lombok |
| **Database** | MongoDB (Local or Atlas) |
| **AI / Machine Learning** | Ollama, Mistral 7B Instruct (`mistral:latest`) |

---

## 📋 Prerequisites

Ensure you have the following installed on your machine:

1. **Java JDK 21+**: [Download Java](https://www.oracle.com/java/technologies/downloads/)
2. **Node.js 18+ & npm**: [Download Node.js](https://nodejs.org/)
3. **MongoDB Community Server 6+**: [Download MongoDB](https://www.mongodb.com/try/download/community)
4. **Ollama**: [Download Ollama](https://ollama.com/) (Required for local AI demand forecasting)

---

## 🚀 Quick Start Guide

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/smartpos.git
cd smartpos
```

### 2. Configure Environment Variables
Copy `.env.example` to create your local `.env` files:

```bash
# Root / Backend environment template
cp .env.example backend/.env

# Frontend environment template
cp frontend/.env.example frontend/.env
```

---

### 3. Setup & Start Local AI (Ollama)

1. Start the Ollama server:
   ```bash
   ollama serve
   ```
2. In a separate terminal, pull the Mistral model:
   ```bash
   ollama pull mistral:latest
   ```

---

### 4. Start the Backend (Spring Boot)

1. Ensure MongoDB service is running locally (`mongodb://localhost:27017`).
2. Navigate to the `backend` folder and run:
   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```
   *(On Windows PowerShell: `.\mvnw.cmd spring-boot:run`)*

The backend will automatically seed initial demo data and launch on **http://localhost:8080**.

---

### 5. Start the Frontend (Vite + React)

1. Open a new terminal and navigate to `frontend`:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
2. Open your browser and navigate to **http://localhost:5173**.

---

## 🔑 Default Development Credentials

Upon first startup, `DatabaseSeeder` populates sample accounts for testing:

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@smartpos.com` | `admin123` | Full access to all modules, AI predictions, and user management |
| **Store Manager** | `manager@smartpos.com` | `manager123` | Inventory, reports, purchase orders, expenses, customer CRM |
| **Cashier** | `cashier@smartpos.com` | `cashier123` | POS checkout, order processing, and customer lookup |

> ⚠️ **IMPORTANT**: Change these passwords immediately in production environments via the User Management interface or database configuration.

---

## ⚙️ Environment Variables

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `PORT` | `8080` | Backend HTTP server port |
| `MONGODB_URI` | `mongodb://localhost:27017/smartpos` | MongoDB connection URI |
| `MONGODB_DATABASE` | `smartpos` | Active MongoDB database name |
| `JWT_SECRET` | *(Required - No default)* | Cryptographically secure key used for signing JWT tokens (min. 256 bits / 32 characters) |
| `JWT_EXPIRATION_MS` | `86400000` (24 Hours) | JWT token validity duration in milliseconds |
| `OLLAMA_URL` | `http://localhost:11434` | Local Ollama REST API endpoint |
| `OLLAMA_MODEL` | `mistral:latest` | Local LLM model tag |
| `OLLAMA_TIMEOUT_MS` | `600000` (10 Minutes) | Inference timeout for CPU/GPU model processing |
| `CORS_ALLOWED_ORIGINS`| `http://localhost:5173,http://localhost:3000` | Allowed cross-origin frontend URLs |
| `VITE_API_BASE_URL` | `http://localhost:8080/api` | Frontend API client base URL |

---

## 🔒 Security Best Practices for Production

1. **JWT Secret**: Always set a strong, cryptographically random `JWT_SECRET` environment variable (e.g., generated with `openssl rand -base64 32`).
2. **MongoDB Authentication**: Use authenticated connection strings with proper access control when connecting to production MongoDB instances:
   `mongodb://<username>:<password>@<host>:<port>/smartpos?authSource=admin`
3. **CORS Restrictions**: Limit `CORS_ALLOWED_ORIGINS` strictly to your production domain(s).
4. **Environment Isolation**: Never commit `.env` files containing real production credentials.

---

## 🧪 Testing & Building

### Backend Compilation & Tests
```bash
cd backend
./mvnw clean test
./mvnw clean package
```

### Frontend Typecheck & Production Build
```bash
cd frontend
npm run build
```
Production assets are generated in `frontend/dist/`.

---

## 📄 License
This project is open-source and available under the [MIT License](LICENSE).
