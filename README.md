# YouTube Clone

A YouTube-inspired web application built for the Server-side Technologies course. The project uses React (Vite), Node.js/Express and PostgreSQL.

## Features

- User registration and login
- Password hashing with bcrypt and JWT authentication
- Browse videos stored in PostgreSQL
- Search videos by title, description or channel name
- Add a YouTube video link to the catalogue (authenticated users)
- Watch videos using the YouTube embedded player
- Like and unlike videos
- Add and view comments
- Subscribe to and unsubscribe from channels

> This MVP stores links to YouTube videos and thumbnail URLs. It does not upload or host video files.

## Technology stack

- Frontend: React, Vite, JavaScript, CSS
- Backend: Node.js, Express
- Database: PostgreSQL
- Authentication: bcrypt and JSON Web Tokens

## Requirements

- Node.js and npm
- PostgreSQL
- Git

## Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/kklorfff/youtube-clone.git
   cd youtube-clone
   ```

2. Create a PostgreSQL database named `youtube_clone`.

3. Create the tables used by the application. The database must contain `users`, `videos`, `likes`, `comments` and `subscriptions`, with the foreign keys and unique constraints used by the API.

4. Configure the backend environment. Create `backend/.env` (do not commit this file):

   ```env
   PORT=3000
   DB_HOST=127.0.0.1
   DB_PORT=5432
   DB_NAME=youtube_clone
   DB_USER=postgres
   DB_PASSWORD=your_postgres_password
   JWT_SECRET=replace_with_a_long_random_secret
   ```

   Use the database variable names expected by `backend/db.js` in your local version. Never publish your real database password or JWT secret.

5. Install and start the backend:

   ```bash
   cd backend
   npm install
   npm start
   ```

   The API runs at `http://localhost:3000`.

6. In a second terminal, install and start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Vite prints the local frontend URL, normally `http://localhost:5173`.

## Main API routes

| Method | Route | Purpose | Authentication |
|---|---|---|---|
| POST | `/api/auth/register` | Register a user | No |
| POST | `/api/auth/login` | Sign in and receive a JWT | No |
| GET | `/api/auth/profile` | Get current user profile | Yes |
| GET | `/api/videos` | List videos; optional `?search=` query | No |
| POST | `/api/videos` | Add a YouTube video link | Yes |
| GET | `/api/likes/:videoId` | Get like count and current user's state | Yes |
| POST | `/api/likes/:videoId` | Toggle a like | Yes |
| GET | `/api/comments/:videoId` | List comments | No |
| POST | `/api/comments/:videoId` | Add a comment | Yes |
| GET | `/api/subscriptions/:channelName` | Get subscription state and count | Yes |
| POST | `/api/subscriptions/:channelName` | Toggle subscription | Yes |

Authenticated requests use the header `Authorization: Bearer <token>`.

## Security

- Passwords are stored as bcrypt hashes.
- Protected routes validate JWTs.
- Secrets and local environment files must remain out of version control.
