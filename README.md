# Student Information Management System

A complete Node.js CRUD application for managing student records with a MySQL database hosted on Aiven and deployed on Render.

## Features

- Add student records
- View all student records
- Update student information
- Delete student records
- Cloud database integration using MySQL on Aiven

## Aiven Database Setup

1. Create a MySQL service in Aiven.
2. Copy the service hostname, port, database name, username, and password.
3. Store those values in Render environment variables or a local `.env` file.

## Deployment Link

- Render deployment: https://<your-render-app>.onrender.com

## Environment Variables

Set the following variables in Render (or in your local `.env` file):

- `DB_HOST` — the Aiven hostname
- `DB_PORT` — the Aiven port (usually `3306`)
- `DB_NAME` — the Aiven database name
- `DB_USER` — the Aiven database username
- `DB_PASSWORD` — the Aiven database password
- `PORT` — the port Render will use (for example `3000`)

## Local Development

1. Install dependencies
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and replace the placeholder values with your Aiven credentials.
3. Start the server
   ```bash
   npm start
   ```
4. Open the app in your browser at `http://localhost:3000`

## Render Deployment Notes

- Use the Render environment variables listed above.
- The server will create the `students` table automatically on startup.
- The `/health` route returns a JSON status response for deployment checks.

## Notes

- Do not commit database credentials to GitHub.
- Use Render environment variables for production secrets.
- Replace the deployment link in this README after deploying the app on Render.
