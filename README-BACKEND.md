# REI LEAD TO DEAL — Backend Setup

## 1. Install Dependencies
```bash
npm install
```

## 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your SMTP App Password (and optional GoHighLevel webhook URL):
```bash
cp .env.example .env
```

## 3. Place Frontend Files
Place your `index.html` (and frontend assets) inside a `public/` directory next to `server.js`.

## 4. Start Server
```bash
npm start
```
