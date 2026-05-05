# Chat App

A real-time chat application built with React + Vite (client) and Node.js + Express + Socket.IO (server). Features include user auth, direct 1:1 conversations, message attachments (Cloudinary), read receipts, and profile management.

## Tech stack

- Client: React, TypeScript, Vite, Tailwind CSS
- Server: Node.js, TypeScript, Express, Mongoose (MongoDB), Socket.IO
- Storage: Cloudinary for image uploads
- Authentication: JWT via cookies
- Dev tooling: pnpm, ESLint, Prettier

## Repo structure

- `client/` — React app (Vite)
- `server/` — Express API and Socket.IO server

## Key features

- Register / Login
- Real-time messaging with Socket.IO
- Image attachments (Cloudinary)
- Mark messages as read
- Delete messages (sender only) with realtime sync
- Update user profile (avatar, name, bio)

## Environment variables

Create a `.env` in the `server/` folder with at least:

```
PORT=3000
MONGO_URI=mongodb://localhost:27017/chat-app
JWT_SECRET=your_jwt_secret
CORS_ORIGIN=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

For the client, set `VITE_API_URL` to the server base URL in `client/.env` (e.g. `VITE_API_URL=http://localhost:3000`).

## Local development

Prerequisites: Node >= 20, pnpm

Install dependencies:

```bash
pnpm -w install
```

Run server (from repo root):

```bash
pnpm -C server dev
```

Run client:

```bash
pnpm -C client dev
```

Open the client in the browser (Vite will print the URL, usually `http://localhost:5173`).

## Build for production

Build client and server (TypeScript compile):

```bash
pnpm -C client build
pnpm -C server build
```

Then run the compiled server:

```bash
pnpm -C server start
```

## API (high level)

- `POST /api/auth/register` — register user
- `POST /api/auth/login` — login (returns JWT cookie)
- `POST /api/auth/check-auth` — verify session
- `GET /api/users/search?q=...` — search users
- `PUT /api/users/profile` — update profile (multipart/form-data, optional `avatar` file)

- `POST /api/messages/send` — send message (multipart/form-data for optional `image` file)
- `GET /api/messages?conversationId=...&limit=50&skip=0` — fetch paginated messages
- `PATCH /api/messages/:id/read` — mark a message read
- `PATCH /api/messages/conversation/:conversationId/read` — mark conversation read
- `DELETE /api/messages/:id` — delete a message (sender only)

- `GET /api/conversations` — list conversations
- `POST /api/conversations` — create/get conversation with a user
- `DELETE /api/conversations/:id` — delete conversation + messages

All message/conversation endpoints require authentication (JWT cookie).

## Socket.IO

Clients connect to the Socket.IO server with `userId` as a query parameter. The server emits events like:

- `newMessage` — when a new message arrives
- `message:read` — when a message is read
- `message:deleted` — when a message is deleted
- `conversation:update` — when conversation metadata (lastMessage/unreadCount) changes
- `onlineUsers` / `user:offline` — presence eventsW

## Profile updates

The client provides a profile page that allows changing `name`, `bio`, and uploading an `avatar`. The server accepts multipart `PUT /api/users/profile` and returns the updated profile (the client persists it in cookies).

## Notes

- Image uploads use Cloudinary. Configure the Cloudinary env vars before testing uploads.
- Deleting a message removes its Cloudinary asset when present, updates conversation last message, and emits realtime events to participants.
