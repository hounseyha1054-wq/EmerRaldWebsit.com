# Emerald Bistro — Restaurant Ordering, Reservation & Admin System

A full-stack restaurant web application for **Emerald Bistro**, featuring a customer storefront, an admin management dashboard, and a Node.js/Express REST API.

---

## Architecture Overview

| Service | Folder | Dev Port | Purpose |
| :--- | :--- | :--- | :--- |
| **Customer Storefront** | `front-end/` | `5173` | Menu browsing, cart, KHQR & Cash checkout, table reservations, auth |
| **Admin Dashboard** | `admin/` | `5174` | Menu CRUD, image uploads, reservation management, daily reports |
| **Backend API** | `back-end/` | `4000` | Express 5 REST API, MongoDB models, Cloudinary uploads, ABA PayWay |

---

## Tech Stack

- **Frontend & Admin:** React 19, Vite 8, Tailwind CSS v4, React Router v7, Axios, React Icons, React Toastify
- **Authentication:** JWT + `bcryptjs` (Email/Password & Admin Login), Appwrite SDK (Google OAuth 2.0)
- **Backend:** Node.js (ESM), Express 5, Mongoose 9, Multer, Cloudinary, CORS
- **Database:** MongoDB Atlas (`menu` database)
- **Payments:** ABA PayWay (KHQR / Hosted Checkout) & Cash Checkout

---

## Project Flow (System Architecture)

```mermaid
flowchart TB
    subgraph Clients["Client Applications"]
        FE["Customer Web App (front-end :5173)"]
        AD["Admin Dashboard (admin :5174)"]
    end

    subgraph Backend["Backend Server (back-end :4000)"]
        API["Express REST API (/api/*)"]
    end

    subgraph Services["Database & External Services"]
        DB[("MongoDB Atlas (menu DB)")]
        CLD["Cloudinary (Dish Images)"]
        APW["Appwrite (Google OAuth)"]
        ABA["ABA PayWay (KHQR / Payment)"]
    end

    FE -->|"Axios HTTP Requests"| API
    AD -->|"Axios HTTP Requests"| API
    FE -->|"Google OAuth 2.0"| APW
    API -->|"Mongoose Queries"| DB
    API -->|"Upload Menu Photos"| CLD
    API -->|"QR / Transaction / Callback"| ABA
```

### How the System Works
1. **Menu & Storefront Data:** When a visitor opens `front-end`, the app requests `GET /api/product/list` from `back-end`, which queries MongoDB and returns the menu items sorted newest first.
2. **Authentication:** Customers can register/log in with email & password (handled by `back-end` with JWT & `bcryptjs`) or sign in with Google via Appwrite (`/oauth-callback`). Admin users authenticate separately via `POST /api/user/admin`.
3. **Media Storage:** When an admin uploads a dish photo in `admin`, Multer receives the file and `back-end` uploads it to Cloudinary, saving the secure URL in MongoDB.
4. **Order & Payment Processing:** `back-end` validates cart item IDs and quantities against MongoDB, calculates the total on the server, and stores the order in the `orders` collection (for **KHQR** / **ABA PayWay** or **Cash**).
5. **Reservations & Reporting:** Customer bookings are saved in MongoDB via `POST /api/reservation/add` and managed in `admin`, which also generates printable daily reports and CSV exports.

---

## User Flow

### 1. Customer Flow

```mermaid
flowchart TD
    Start["Open Storefront"] --> LoadMenu["Auto-fetch Menu (GET /api/product/list)"]
    LoadMenu --> Browse["Browse & Filter Menu by Category"]
    Browse --> Cookie{"Cookies Accepted?"}
    Cookie -- "No" --> AcceptCookie["Accept Cookies in Banner"]
    AcceptCookie --> AuthCheck
    Cookie -- "Yes" --> AuthCheck{"Signed In?"}

    AuthCheck -- "No" --> Login["Sign In / Sign Up (Google OAuth or Email/Password)"]
    Login --> Action
    AuthCheck -- "Yes" --> Action{"Choose Action"}

    Action -- "Order Food" --> AddCart["Select Dish & Quantity -> Add to Cart"]
    AddCart --> Drawer["Open Cart Drawer -> Click CHECKOUT"]
    Drawer --> PayMethod{"Choose Payment Method"}

    PayMethod -- "KHQR" --> ScanQR["Scan KHQR -> Click I've Already Paid"]
    ScanQR --> SaveQR["POST /api/payment/create-qr"]
    PayMethod -- "Cash" --> PlaceCash["Click CONFIRM CASH ORDER"]
    PlaceCash --> SaveCash["POST /api/payment/create-cash"]

    SaveQR --> DoneOrder["Order Confirmed & Cart Cleared"]
    SaveCash --> DoneOrder

    Action -- "Book a Table" --> FillForm["Fill Name, Email, Phone, Date, Time, Guests"]
    FillForm --> SubmitRes["POST /api/reservation/add"]
    SubmitRes --> DoneRes["Reservation Confirmed"]
```

**Customer Journey Steps:**
1. **Browse Menu:** View all dishes or filter by category (`All`, `Spaghetti`, `Pizza`, `Rice`, `Noodles`, `Chicken`, `Drinks`), then click any dish to view its details.
2. **Accept Cookies:** Accept the cookie banner to enable Sign In, Cart ordering, and Table Reservations.
3. **Sign In:** Authenticate via **Continue with Google** (Appwrite OAuth) or **Email & Password**.
4. **Order & Checkout:**
   - Add dishes with desired quantities to the cart.
   - Open the **Cart Drawer** and click **CHECKOUT**.
   - Choose **KHQR** (scan the QR code and confirm payment) or **Cash** (confirm cash order to pay at pickup or at the restaurant).
   - Once confirmed, the cart clears automatically.
5. **Table Reservation:** Fill out the booking form (contact info, date, 1-hour time slot between 9:00 AM–9:00 PM, and guest count) and submit.

---

### 2. Admin Flow

```mermaid
flowchart TD
    AStart["Open Admin Dashboard"] --> ALogin["Admin Login (POST /api/user/admin)"]
    ALogin --> ADash["Dashboard (Stats & Today's Confirmed Bookings)"]
    ADash --> ANav{"Admin Action"}

    ANav -- "Add Menu" --> AAdd["Upload Image + Dish Info -> POST /api/product/add"]
    ANav -- "Menu List" --> AList["Search / Filter / Edit / Delete Items"]
    ANav -- "Reservations" --> ATab["View Bookings -> Update Status or Delete"]
    ANav -- "Daily Report" --> ARep["Select Date -> Print Report or Export CSV"]
```

**Admin Journey Steps:**
1. **Admin Login:** Sign in to access the dashboard.
2. **Dashboard:** View total menu items, total reservations, and today's confirmed bookings.
3. **Menu Management:** Add new dishes with images, search/filter the menu, edit dish details, or delete items.
4. **Reservation Management:** View customer bookings, change booking status (`Pending`, `Confirmed`, `Cancelled`), or delete bookings.
5. **Daily Report:** Pick a date to inspect booking summaries and status breakdowns, print the report, or export it as a `.csv` file.

---

## Project Structure

```text
Emerald_Bistro/
├── back-end/
│   ├── api/index.js                  # Express app entry point, CORS, static uploads, routes
│   ├── config/                       # MongoDB & Cloudinary setup
│   ├── controller/                   # User, Product, Reservation, Payment controllers
│   ├── middleware/                   # Admin JWT auth & Multer file upload
│   ├── model/                        # Mongoose schemas (user, product, reservation, order)
│   └── route/                        # Express API routers
├── front-end/
│   ├── src/
│   │   ├── Components/               # Navbar, Hero, Menu, CartDrawer, PaymentQRModal, ReservationForm, AuthModal
│   │   ├── context/                  # Auth, Cart, Cookie, Menu, Notification contexts
│   │   ├── lib/appwrite.js           # Appwrite OAuth client
│   │   └── pages/                    # Homepage, OAuthCallback, PaymentResult
│   └── vercel.json                   # SPA route rewrite config
└── admin/
    └── src/
        ├── Components/               # Login, Sidebar
        └── pages/                    # Dashboard, AdminMenu, ListMenu, AdminTable, ReportPage
```

---

## API Endpoints

| Group | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Health** | `GET` | `/` | Check API status |
| **Auth** | `POST` | `/api/user/register` | Register a customer account |
| | `POST` | `/api/user/login` | Customer login |
| | `POST` | `/api/user/admin` | Admin login |
| **Menu** | `GET` | `/api/product/list` | Fetch all menu items |
| | `POST` | `/api/product/add` | Add menu item with image |
| | `PUT` | `/api/product/update/:id` | Update menu item |
| | `DELETE` | `/api/product/remove/:id` | Delete menu item |
| **Reservation** | `POST` | `/api/reservation/add` | Create a table reservation |
| | `GET` | `/api/reservation/get` | Fetch all reservations |
| | `DELETE` | `/api/reservation/remove/:id` | Delete a reservation |
| **Payment** | `POST` | `/api/payment/create` | Create ABA PayWay hosted checkout |
| | `POST` | `/api/payment/create-qr` | Create order & generate KHQR |
| | `POST` | `/api/payment/create-cash` | Create Cash payment order |
| | `POST` | `/api/payment/callback` | ABA PayWay webhook verification |
| | `GET` | `/api/payment/status/:transactionId` | Check payment status |

---

## How to Install, Run & Build

### 1. Install Dependencies

```bash
cd back-end && npm install
cd ../front-end && npm install
cd ../admin && npm install
```

### 2. Run Locally (Development)

```bash
# Terminal 1 — Backend (http://localhost:4000)
cd back-end
npm run server   # or: npm start

# Terminal 2 — Customer Storefront (http://localhost:5173)
cd front-end
npm run dev

# Terminal 3 — Admin Dashboard (http://localhost:5174)
cd admin
npm run dev
```

### 3. Build for Production

```bash
# Build Customer Storefront
cd front-end
npm run build

# Build Admin Dashboard
cd ../admin
npm run build

# Start Backend Server
cd ../back-end
npm start
```

---

## AI Agent on Telegram

Customers can chat with the restaurant's Telegram bot in Khmer or English to see the menu, place an order, or book a table. The bot is an **AI agent**: a Google Gemini model (free tier of the Gemini API) reads each message and decides which back-end function ("tool") to call.

```mermaid
flowchart LR
    C["Customer on Telegram"] -->|"message"| W["POST /api/telegram/webhook"]
    W --> L["Agent loop (agent/agent.js)"]
    L <-->|"conversation + tool list"| M["Gemini API"]
    L -->|"runs the tool the model asked for"| T["Tools (agent/tools.js)"]
    T --> DB[("MongoDB")]
    T -->|"order alert"| O["Owner on Telegram"]
    L -->|"reply"| C
```

| File | Purpose |
| :--- | :--- |
| `back-end/agent/tools.js` | The four tools: `get_menu`, `create_order`, `confirm_payment`, `make_reservation`. Each has a definition (sent to the model) and a handler (run on the server). |
| `back-end/agent/agent.js` | The agent loop: ask the model, run the tools it requests, send the results back, repeat until it answers. |
| `back-end/agent/sessions.js` | Conversation memory, one session per customer. |
| `back-end/agent/commands.js` | The command menu shown when a customer types `/`: `/start`, `/menu`, `/order`, `/reserve`, `/help`. |
| `back-end/route/telegramRouter.js` | Telegram webhook: receives messages, sends replies and the KHQR image. |

**Safety rules built in**

- Prices and totals are calculated on the server from MongoDB, with the same code as the website checkout. The model never sets a price.
- The agent must show the full order and get a clear "yes" before it creates one.
- The agent cannot mark an order as paid. It records "customer says paid" and the owner checks the ABA app.
- A chat can only confirm its own orders. The webhook rejects requests without the Telegram secret, and each chat has an hourly message limit.

**Try it in the terminal** (needs `MONGODB_URL` and a free `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com) in `back-end/.env`):

```bash
cd back-end
npm install
npm run agent:chat
```

**Connect it to Telegram:** set `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `GEMINI_API_KEY` and (optional) `KHQR_IMAGE_URL` on the server, set `PUBLIC_API_URL` locally, then run `npm run telegram:set-webhook` once.

**Tests** (no API key or database needed): `npm test`
