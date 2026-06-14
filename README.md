# BankFlow AI

A mobile-first banking compliance training prototype featuring:
1. **AI Mentor**: A policy-grounded chatbot.
2. **Fraud Investigation Simulator**: AI-scored case studies.

## Setup

1. Copy `.env.local.example` to `.env.local` and add your `DEEPSEEK_API_KEY`.
   ```bash
   cp .env.local.example .env.local
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server (listening on all interfaces for mobile testing):
   ```bash
   npm run dev -- -H 0.0.0.0
   ```

Then, open `http://localhost:3000` on your browser, or `http://<your-ip>:3000` on your mobile device connected to the same network.
