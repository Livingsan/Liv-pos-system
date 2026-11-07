# LivPOS Frontend

The web user interface for LivPOS, built with React 19, TypeScript, and Vite.

## Setup & Running

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   Copy `.env.example` to `.env` if custom API URL is needed:
   ```bash
   cp .env.example .env
   ```
   Default `VITE_API_BASE_URL` is `http://localhost:8080/api`.

3. **Start development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173`.

4. **Production build:**
   ```bash
   npm run build
   ```
