# FracturePlan AI — Developer Setup Guide

AI-powered panfacial fracture treatment planning app.
Built with React Native (Expo) + Express.js + Groq AI.
Runs as a **mobile app** (iOS/Android) or **web app** in the browser — same codebase.

---

## Step 1 — Install Node.js

1. Go to https://nodejs.org
2. Download the **LTS** version (v20 or higher)
3. Run the installer — keep all default options checked
4. Verify:
   ```
   node --version
   npm --version
   ```

---

## Step 2 — Install pnpm

```
npm install -g pnpm
```

Verify:
```
pnpm --version
```

---

## Step 3 — Get a Free Groq API Key

The AI analysis feature uses Groq (free, no credit card needed).

1. Go to https://console.groq.com
2. Sign up and go to **API Keys** → **Create API Key**
3. Copy the key (starts with `gsk_...`)

---

## Step 4 — Configure Environment Variables

### API Server
Edit `api-server/.env`:
```env
PORT=3000
GROQ_API_KEY=your_groq_api_key_here
DB_DIR=./data
```

### App
Edit `fracture-planner/.env`:
```env
EXPO_PUBLIC_API_URL=http://YOUR_LOCAL_IP:3000/api
```

> **Important:** The `.env` file may already contain someone else's IP address. You must replace it with your own — it will not work otherwise.

---

### How to find your local IP address

**Windows:**
1. Press `Win + R`, type `cmd`, press Enter
2. Run:
   ```
   ipconfig
   ```
3. Look for the section matching your connection (usually "Wireless LAN adapter Wi-Fi" or "Ethernet adapter")
4. Copy the **IPv4 Address** — it looks like `192.168.x.x`

Example output:
```
Wireless LAN adapter Wi-Fi:
   IPv4 Address. . . . . . . . . . . : 192.168.1.42   <-- use this
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 192.168.1.1
```

**Mac:**
1. Open Terminal
2. Run:
   ```
   ipconfig getifaddr en0
   ```
   (use `en1` if that returns nothing — en0 is Wi-Fi, en1 is Ethernet on some Macs)

**Linux:**
1. Open Terminal
2. Run:
   ```
   hostname -I
   ```
3. Use the first IP shown (e.g. `192.168.1.42`)

---

### Update the .env file

Open `fracture-planner/.env` and set your IP:
```env
EXPO_PUBLIC_API_URL=http://192.168.1.42:3000/api
```
Replace `192.168.1.42` with your actual IP from the steps above.

> If you are running the app in a browser on the same machine as the API server, you can skip all of the above and just use:
> ```env
> EXPO_PUBLIC_API_URL=http://localhost:3000/api
> ```

---

## Step 5 — Install Dependencies

```
pnpm install
```

Run this once from the project root. It installs everything for all packages.

---

## Step 6 — Start the Project

### Option A — Use the launcher (Windows)

Double-click **`start.bat`** in the project root.

```
==========================================
 FracturePlan AI — Launcher
==========================================

 [1] API Server only
 [2] Mobile app (Expo)
 [3] Web app (browser)
 [4] API Server + Mobile app  (2 windows)
 [5] API Server + Web app     (2 windows)
 [6] Install dependencies
 [0] Exit
```

Pick **[5]** to run the full web stack, or **[4]** for mobile development.

### Option B — Manual (any OS)

Open two terminals in the project root:

**Terminal 1 — API server:**
```
pnpm api
```

**Terminal 2 — Web app:**
```
pnpm --filter @workspace/fracture-planner run web
```

**Terminal 2 — Mobile app (Expo):**
```
pnpm app
```
Then press `w` (web), `a` (Android), `i` (iOS), or scan the QR code with Expo Go.

---

## Step 7 — Expo Go on Your Phone (optional)

- Android: https://play.google.com/store/apps/details?id=host.exp.exponent
- iOS: https://apps.apple.com/app/expo-go/id982107779

Phone and computer must be on the same Wi-Fi network.

---

## Database

The app uses **SQLite** via [Drizzle ORM](https://orm.drizzle.team) and [@libsql/client](https://github.com/tursodatabase/libsql-client-ts). No installation or migration commands are needed — the database file and all tables are created automatically when the API server starts for the first time.

**Where the file lives:**
```
api-server/data/fracture-planner.db
```
This path is controlled by `DB_DIR` in `api-server/.env` (defaults to `./data`).

**Tables created automatically:**
- `users` — registered doctors/users
- `patients` — patient records linked to a doctor
- `scans` — uploaded X-ray/CT scans with AI analysis results

**To reset the database** (wipe all data and start fresh):
```
del api-server\data\fracture-planner.db
```
The file will be recreated with empty tables on the next server start.

---

## Project Structure

```
├── start.bat                    # Windows launcher — start everything from here
├── api-server/                  # Express.js REST API (port 3000)
├── fracture-planner/            # Expo app — runs on mobile AND web
└── packages/
    ├── db/                      # SQLite via Drizzle ORM
    ├── api-zod/                 # Shared Zod validation schemas
    └── integrations-openai-ai-server/  # Groq AI client
```

---

## Sharing / Zipping the Project

Delete these before zipping:
- `node_modules/`
- `api-server/node_modules/`
- `fracture-planner/node_modules/`
- `packages/*/node_modules/`
- `fracture-planner/.expo/`

Recipient runs `pnpm install` (or picks option 6 in `start.bat`) after unzipping.

---

## Common Issues

**"Invalid token" after restarting the server**
Tokens are in-memory. Log out and back in on the app.

**Registration or login fails immediately**
The `fracture-planner/.env` file likely has someone else's IP in `EXPO_PUBLIC_API_URL`. Follow the "How to find your local IP address" steps in Step 4 and update it to your own IP.

**App can't connect to API**
- Make sure the API server is running
- Check `EXPO_PUBLIC_API_URL` has the correct local IP
- Phone and PC must be on the same Wi-Fi

**Analysis failed**
- Verify `GROQ_API_KEY` in `api-server/.env`
- Check the API server terminal for the error

**pnpm not found**
Run `npm install -g pnpm` and try again.

**Port 3000 already in use**
Set `PORT=3001` in `api-server/.env` and update `EXPO_PUBLIC_API_URL` to match.
