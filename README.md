# Task Management REST API

A REST API for managing personal tasks, with JWT authentication and a React client. Built with Node.js, Express 5, MongoDB and React.

**Live demo:** https://task-manager-rqau.onrender.com (free hosting, so the first request can take up to a minute)

![Task list with status tabs, search, and priority labels](docs/screenshot.png)

## Features

- Register and log in with JWT; passwords are hashed with bcrypt
- Create, read, update and delete tasks
- Status (`todo`, `in-progress`, `done`) and priority (`low`, `medium`, `high`)
- Filtering, search, sorting and pagination
- Each user can only reach their own tasks
- Input validation with field-level messages and consistent error responses
- Rate limiting on login and registration, and security headers through Helmet

## Setup

You need Node.js 20.19 or newer and a MongoDB database (local or [Atlas](https://www.mongodb.com/atlas)).

```bash
git clone https://github.com/ash161204/Task_Manager.git
cd Task_Manager
npm install
npm install --prefix frontend
cp .env.example .env
```

Fill in `.env`:

| Variable | Required | Description |
| --- | --- | --- |
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | No | Token lifetime, default `7d` |
| `PORT` | No | API port, default `5000` |

Start the API and the client in two terminals:

```bash
npm run dev            # API on http://localhost:5000
npm run dev:frontend   # client on http://localhost:5173
```

## Tests

```bash
npm test
```

The tests run against a temporary in-memory MongoDB, so they never touch your database. The first run downloads a MongoDB binary, which can take a few minutes.

## API

Send the token from register or login with every request marked **Yes**:

```
Authorization: Bearer <token>
```

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | No | Create an account: `name`, `email`, `password` |
| POST | `/api/auth/login` | No | Log in: `email`, `password` |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/tasks` | Yes | List tasks |
| GET | `/api/tasks/stats` | Yes | Number of tasks in each status |
| POST | `/api/tasks` | Yes | Create a task: `title`, and optionally `description`, `status`, `priority` |
| GET | `/api/tasks/:id` | Yes | Get one task |
| PATCH | `/api/tasks/:id` | Yes | Update any of the task fields |
| DELETE | `/api/tasks/:id` | Yes | Delete a task |
| GET | `/api/health` | No | Health check |

`GET /api/tasks` accepts these query parameters:

| Parameter | Values | Default |
| --- | --- | --- |
| `status` | `todo`, `in-progress`, `done` | all |
| `priority` | `low`, `medium`, `high` | all |
| `search` | text to find in the title or description | none |
| `sort` | `newest`, `oldest`, `priority` | `newest` |
| `page` | 1 or more | `1` |
| `limit` | 1 to 100 | `20` |

### Example

```bash
curl -X POST http://localhost:5000/api/tasks \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"title": "Prepare demo", "priority": "high"}'
```

```json
{
  "_id": "6769a1f0c2b7a94d1e5f0a11",
  "title": "Prepare demo",
  "description": "",
  "status": "todo",
  "priority": "high",
  "user": "6769a1c8c2b7a94d1e5f0a0e",
  "createdAt": "2026-12-23T15:00:00.000Z",
  "updatedAt": "2026-12-23T15:00:00.000Z"
}
```

### Errors

Every error has a `message`. Validation errors also list the fields:

```json
{
  "message": "Validation failed",
  "errors": [{ "field": "title", "message": "Title is required" }]
}
```

| Status | Meaning |
| --- | --- |
| 400 | Invalid input |
| 401 | Missing, invalid or expired token, or wrong login details |
| 404 | Not found, including tasks that belong to another user |
| 409 | Email already registered |
| 429 | Too many failed login or registration attempts |
| 500 | Unexpected server error |

## Project structure

```
backend/
  config/        database connection
  controllers/   request handlers
  middleware/    authentication, validation, errors
  models/        User and Task schemas
  routes/        endpoint definitions
  validators/    request schemas (Zod)
  tests/         API tests
  app.js         Express app
  server.js      entry point
frontend/        React client (Vite, Tailwind CSS)
```

## Deployment

In production, Express serves the built client, so one service is enough. On Render, create a Web Service with:

- **Build command:** `npm run build`
- **Start command:** `npm start`
- **Environment variables:** `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`
