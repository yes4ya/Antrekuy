# Antrekuy — Digital Queue Management System

Antrekuy is a client-side digital queue management prototype built with **React 18**, **Vite 8**, plain CSS and **Lucide React**. It has separate screens for the kiosk, ticket status, counter staff, a TV display and an admin dashboard, keeps them in sync across browser tabs with `BroadcastChannel` and `localStorage`, announces calls with text-to-speech, schedules priority tickets 2:1, and prints a QR code that links to each ticket's live status page.

> **Status: prototype.** All data lives in the browser's `localStorage`, so every screen must run in the same browser on the same device. See [Known limitations](#known-limitations) before using it with real customers.

---

## Key Features

1. **Screens** (each has its own link):

   | Screen | Link | What it does |
   | :--- | :--- | :--- |
   | Kiosk | `#/` | Issue a ticket with name, service and category. Shows a QR code that links to the ticket's status page. |
   | Ticket status | `#/status/A-001` | Live status of one ticket: waiting, being served (and at which counter), done or missed. Accepts `A-001`, `a1` or `A 001`. |
   | Counter staff | `#/loket` | Call next, recall, complete, mark missed or forward a ticket to another service. Each account can only open its own counter (Loket 1, 2, 3). |
   | TV display | `#/tv` | Ticket number being served at each counter, live clock and waiting total. Customer names are masked (`Budi Santoso` → `B*** S***`). |
   | Admin | `#/admin` | Totals, full ticket history, queue reset and CSV export. |

2. **Sync between tabs**: the browser `BroadcastChannel` API and `localStorage` events keep every open tab of the same browser up to date.

3. **Audio announcements**: the Web Speech API (`speechSynthesis`) reads out the ticket number and counter when a ticket is called.

4. **2:1 priority scheduling**: per service, at most two *Prioritas* tickets (elderly, disabled, pregnant) are called in a row, then one *Normal* ticket if one is waiting, so Normal tickets never starve. Inside each category tickets are served first come, first served. The logic lives in `src/services/scheduler.js` and is covered by tests.

5. **CSV export**: UTF-8 with BOM so Excel shows names correctly, and values that start with `=`, `+`, `-` or `@` are escaped so they are not run as formulas.

---

## Tech Stack

- **Framework**: React 18
- **Build tool**: Vite 8 (`@vitejs/plugin-react` 6)
- **Styling**: plain CSS with CSS variables
- **Icons**: Lucide React
- **QR code**: `qrcode.react`
- **State & sync**: React state, `localStorage`, `BroadcastChannel`
- **Tests**: Node's built-in test runner (`node --test`), no extra dependencies

---

## Demo Credentials

For local demos only. These are written in the front-end code, so anyone can read them; do not use this login with real data.

| Role | Username | Password | Counter |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | – |
| **Loket 1** | `loket1` | `loket123` | Loket 1 (Umum) |
| **Loket 2** | `loket2` | `loket234` | Loket 2 (Administrasi) |
| **Loket 3** | `loket3` | `loket345` | Loket 3 (Keuangan) |

---

## Installation & Running Locally

Requires **Node.js 20.19+ or 22.12+** (needed by Vite 8).

1. **Clone the repository**:
   ```bash
   git clone https://github.com/yes4ya/Antrekuy.git
   cd Antrekuy
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```

4. **Run the tests**:
   ```bash
   npm test
   ```

5. **Build for production**:
   ```bash
   npm run build
   ```

Because the app uses hash links (`#/tv`, `#/status/A-001`), the `dist/` folder works on any static host without server rewrite rules.

---

## Known limitations

These need a backend and are planned as the next step:

- **No sync between devices.** Data is stored in one browser's `localStorage`. A customer who scans the QR code with their own phone opens the right link, but their phone has no queue data, so it shows "not found" until a realtime backend (for example Supabase, Firebase or a Node + WebSocket server) is added.
- **Login is client-side only.** Passwords are in the JavaScript bundle and the session is a plain JSON value in `localStorage`, so it can be edited in DevTools. Real use needs server-side authentication with hashed passwords.
- **Ticket numbers can collide** if two kiosks register at the same moment, because numbering is a read-modify-write on `localStorage`.
- **No automatic daily reset.** Numbers keep counting up until an admin presses Reset.

---

## License

MIT License — Created by Yesaya Roy Nugraha. See [LICENSE](LICENSE).
