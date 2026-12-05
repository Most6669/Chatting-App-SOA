# Live Chat System (CS425, Service-Oriented Computing)

One NestJS server that serves a **WebSocket (Socket.IO)** chat and an **SSE** statistics stream at the same time.
Messages are stored in **MongoDB**. The chat page and the admin dashboard are **Next.js** pages.

| Folder | What it is | Address |
|---|---|---|
| `server/` | NestJS: chat gateway, REST route, SSE stream | http://localhost:4000 |
| `client/` | Next.js: chat page and dashboard | http://localhost:3000 |

## What you need

- Node.js 22 or newer (built and tested with Node 24)
- A MongoDB database. A free MongoDB Atlas cluster works. In Atlas, add your IP address under **Network Access**, or the server cannot connect.

## Setup (first time only)

All commands are PowerShell and start in the project folder.

```powershell
cd server
npm install
Copy-Item .env.example .env   # skip this if you already have a .env, it would overwrite it
cd ..\client
npm install
cd ..
```

Then open `server\.env` and fill it in:

| Variable | Meaning |
|---|---|
| `MONGODB_URI` | Your MongoDB connection string (required). The app uses a database named `chat`. |
| `PORT` | Server port. Default `4000`. |
| `ADMIN_PASSWORD` | The password that makes a user an admin. Change it from the example value. |
| `CLIENT_URL` | Address of the Next.js client, allowed by CORS. Default `http://localhost:3000`. |

The client needs no settings. Only if the server is not on `http://localhost:4000`, copy `client\.env.example` to `client\.env.local` and change `NEXT_PUBLIC_SERVER_URL`.

## Run

Use two terminals.

```powershell
# terminal 1
cd server
npm start
```

```powershell
# terminal 2
cd client
npm run dev
```

- Chat: http://localhost:3000
- Dashboard: http://localhost:3000/admin

## Running more than one client

Every browser tab is a separate client. Open http://localhost:3000 in several tabs (or several browsers) and give each one a **different name**.

| Tab | Name | Room | Admin password |
|---|---|---|---|
| 1 | boss | one | your `ADMIN_PASSWORD` |
| 2 | ann | one | empty |
| 3 | bob | one | empty |
| 4 | cat | two | empty |
| 5 | (dashboard at `/admin`) | | |

There are three rooms: `one`, `two` and `three`. To change them, edit both `server/src/chat/rooms.ts` and `client/app/rooms.js`.

## Admin role

Type the `ADMIN_PASSWORD` from `server\.env` into the optional box when joining. Leave it empty to join as a normal user.
An admin sees **Mute** and **Kick** buttons next to online users.

- **Mute:** that name can no longer send messages.
- **Kick:** the user is removed and that name cannot rejoin that room.

## Trying each feature

| Feature | How to see it |
|---|---|
| Rooms | A message from ann reaches boss and bob, not cat. |
| Typing indicator | Type in ann's box; the others in room `one` see "ann typing...". |
| State recovery | Click **Disconnect** on bob, send messages from ann, click **Reconnect**. |
| Rate limiting | Send more than 2 messages within one second. |
| Connection state | Close a tab; the user list shows that name as offline. |
| Persistence | Stop the server (Ctrl+C), start it again, join the room. The history is there. |
| Kick and mute | Use the buttons in boss's tab. |
| Dashboard | Keep `/admin` open while chatting; it updates every second. |

## Routes and events

HTTP: `GET /rooms` (rooms and their user counts), `GET /stats` (SSE stream, one update per second).

| Socket.IO event | Direction | Payload |
|---|---|---|
| `join` | client to server | `{ name, room, sessionId, lastSeq, adminPassword }` |
| `sendMessage` | client to server | `{ text }` |
| `typing` | client to server | `{ isTyping }` |
| `mute`, `kick` | client to server (admin) | `{ name }` |
| `history` | server to client | list of messages `{ seq, room, user, text, createdAt }` |
| `message` | server to client | one message |
| `typing` | server to client | `{ name, isTyping }` |
| `presence` | server to client | list of `{ name, room, online, isAdmin, muted }` |
| `notice`, `errorMsg`, `joinError`, `kicked` | server to client | text |

## Tests

```powershell
cd server
npm test
```

They run without a database.

## Known limits

- Only messages are saved. Online users, mutes, kicks and statistics are kept in memory and reset when the server restarts.
- There are no accounts. Mutes and kicks go by name, so a different name gets around them.
- There is no unmute or unkick.
- `/rooms`, `/stats` and `/admin` are not password protected.
- Run only one server against a database, because the server numbers the messages itself.
