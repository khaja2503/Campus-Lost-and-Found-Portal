# Foundly | Campus Lost & Found Portal

A full-stack Lost & Found portal for a campus community. The interface uses a dark editorial look, lime accents, soft glass panels, responsive item cards and a simple community-first flow.

## Features

- Responsive, modern frontend
- Register and log in with hashed passwords and JWT sessions
- Create lost/found listings with category, location, date, description and optional image
- Browse, search and filter listings
- Submit a claim message for a listing
- Listing owners can update listing status through the API or delete their own listings
- MongoDB database integration
- Image upload (maximum 5 MB)

## Project structure

```text
Campus-Lost-and-Found-Portal/
├── backend/
│   ├── config/database.js
│   ├── middleware/auth.js
│   ├── models/ (User, Item, Claim)
│   ├── routes/ (auth, items)
│   ├── uploads/
│   └── server.js
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── .env.example
├── .gitignore
└── package.json
```

## Run locally

### 1. Requirements
- Node.js 18 or later
- MongoDB Atlas account or local MongoDB
- VS Code (optional)

### 2. Install dependencies

Open a terminal in the project root:

```bash
npm install
```

### 3. Configure environment

Copy `.env.example` to a new file named `.env` in the project root (same level as `package.json`).

Set your values:

```env
PORT=5000
MONGO_URI=mongodb+srv://DB_USERNAME:DB_PASSWORD@YOUR_CLUSTER.mongodb.net/campus_lost_found?retryWrites=true&w=majority
JWT_SECRET=use_a_long_random_secret_here
```

Important:
- Use a **MongoDB Database Access user** username and password, not your MongoDB website login.
- Replace the cluster host with the exact host shown in Atlas → Connect → Drivers.
- Do not include `<` or `>` around the password.
- If a password contains URL-reserved characters, URL-encode the password portion.
- In Atlas → Network Access, allow your current IP address.
- Never upload `.env` to GitHub. `.gitignore` already excludes it.

### 4. Start the app

```bash
npm run dev
```

Open: `http://localhost:5000`

The API health check is: `http://localhost:5000/api/health`

## Main API endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | API health check |
| POST | `/api/auth/register` | Public | Create account |
| POST | `/api/auth/login` | Public | Sign in |
| GET | `/api/auth/me` | Login required | Current user |
| GET | `/api/items` | Public | Search and filter listings |
| POST | `/api/items` | Login required | Create listing (multipart form) |
| GET | `/api/items/mine` | Login required | Current user's listings |
| POST | `/api/items/:id/claims` | Login required | Submit a claim |
| GET | `/api/items/claims/mine` | Login required | Current user's claims |
| PATCH | `/api/items/:id/status` | Owner only | Update listing status |
| DELETE | `/api/items/:id` | Owner only | Delete listing |

For protected routes, send:
`Authorization: Bearer YOUR_JWT_TOKEN`

## Suggested Postman testing

1. Register: `POST /api/auth/register` with JSON `{ "name":"Test User", "email":"test@example.com", "password":"test1234" }`.
2. Copy the returned token.
3. Create a listing: `POST /api/items`, choose `form-data`, add fields `title`, `description`, `category`, `type`, `location`, `date`, `contactName`, `contactEmail`, and optional `image` (File). Add Bearer token.
4. Browse: `GET /api/items`.
5. Submit a claim: `POST /api/items/ITEM_ID/claims` with JSON `{ "message":"I can identify the unique sticker on this item." }` and Bearer token.
6. Update status: `PATCH /api/items/ITEM_ID/status` with JSON `{ "status":"returned" }` and the owner's token.
7. Health check: `GET /api/health`.

## Notes before deployment

- Set `MONGO_URI`, `JWT_SECRET`, and `PORT` in your hosting provider's environment settings.
- Use persistent storage or a cloud image service for uploads when deploying. The included local upload folder is suitable for local evaluation, but some hosting platforms use ephemeral filesystems.
- Configure CORS to your deployed frontend origin if you later split frontend and backend hosting.
- This is a student project starter and should be reviewed and tested before production use.
