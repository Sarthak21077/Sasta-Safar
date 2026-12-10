# Sasta Safar – Affordable Inter-District Carpooling Web Application

**Sasta Safar** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) inter-district carpooling web application developed to connect car drivers offering empty seats with travellers seeking affordable inter-district journeys.

---

## Project Structure

```text
sasta-safar/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── bookingController.js
│   │   ├── complaintController.js
│   │   ├── notificationController.js
│   │   ├── paymentController.js
│   │   ├── rideController.js
│   │   └── vehicleController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── Booking.js
│   │   ├── Complaint.js
│   │   ├── Notification.js
│   │   ├── Payment.js
│   │   ├── Ride.js
│   │   ├── Review.js
│   │   ├── User.js
│   │   └── Vehicle.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── bookingRoutes.js
│   │   ├── complaintRoutes.js
│   │   ├── notificationRoutes.js
│   │   ├── paymentRoutes.js
│   │   ├── rideRoutes.js
│   │   └── vehicleRoutes.js
│   ├── utils/
│   │   ├── fareCalculator.js
│   │   └── seedAdmin.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   │   └── carDatabase.js
│   │   ├── components/
│   │   │   ├── BookingModal.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── OfferRideForm.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── RideCard.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── About.jsx
│   │   │   ├── AdminPanel.jsx
│   │   │   ├── BookingPage.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Home.jsx
│   │   │   ├── HowItWorks.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── PostRide.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── Safety.jsx
│   │   │   ├── Signup.jsx
│   │   │   └── Trips.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── styles/
│   │   │   ├── auth.css
│   │   │   ├── dashboard.css
│   │   │   ├── global.css
│   │   │   ├── home.css
│   │   │   ├── howitworks.css
│   │   │   ├── safety.css
│   │   │   └── trips.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Step 1: Required Software Installation

Install the following software on your computer before running the project:

1. **Node.js (LTS v18 or higher)** & **npm**: Download from [https://nodejs.org](https://nodejs.org)
   Verify installation in your terminal:
   ```bash
   node -v
   npm -v
   ```
2. **MongoDB** (choose one):
   - **Option A (Cloud - Recommended for Deployment):** Create a free **MongoDB Atlas** account at [https://www.mongodb.com/atlas](https://www.mongodb.com/atlas)
   - **Option B (Local):** Install **MongoDB Community Server** and **MongoDB Compass** from [https://www.mongodb.com/try/download/community](https://www.mongodb.com/try/download/community)
3. **Git**: Download from [https://git-scm.com](https://git-scm.com)
4. **Visual Studio Code (VS Code)**: Download from [https://code.visualstudio.com](https://code.visualstudio.com)
5. **Postman** (for testing APIs): Download from [https://www.postman.com/downloads](https://www.postman.com/downloads)

---

## Step 2: How to Install Node.js Dependencies

Open a terminal inside the root project folder (`sasta-safar`) and install dependencies for both backend and frontend.

**1. Install Backend Dependencies** (run inside the `backend/` folder):
```bash
cd backend
npm install
```

**2. Install Frontend Dependencies** (run inside the `frontend/` folder):
```bash
cd ../frontend
npm install
```

---

## Step 3: How to Configure MongoDB Atlas

1. Log in to [MongoDB Atlas](https://cloud.mongodb.com).
2. Click **Create** to create a free **M0 Shared Cluster**.
3. Under **Database Access**, click **Add New Database User**:
   - Create a username (for example `sastasafar_user`) and a strong password.
   - Set role to **Read and write to any database**.
4. Under **Network Access**, click **Add IP Address**:
   - For development and Render deployment, choose **Allow Access from Anywhere** (`0.0.0.0/0`).
5. Go back to **Database** -> click **Connect** -> choose **Drivers (Node.js)** -> copy the connection string:
   ```text
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/sasta-safar?retryWrites=true&w=majority
   ```
   Replace `<username>` and `<password>` with your database user's credentials.

---

## Step 4: How to Create and Configure the `.env` File

### Backend `.env`
Inside the `backend/` folder, copy `.env.example` to `.env`:

**On Windows (PowerShell):**
```powershell
cd backend
Copy-Item .env.example .env
```

**On macOS / Linux:**
```bash
cd backend
cp .env.example .env
```

Open `backend/.env` in VS Code and update the values:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/sasta-safar?retryWrites=true&w=majority
JWT_SECRET=enter_a_long_random_secret_string_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Optional Razorpay Test Keys (Leave blank to mark payments as Pending Integration)
RZP_KEY_ID=
RZP_KEY_SECRET=

# Optional Admin Seed Credentials
ADMIN_NAME=Sasta Safar Admin
ADMIN_EMAIL=admin@sastasafar.com
ADMIN_PHONE=9999999999
ADMIN_PASSWORD=ChangeMe123!
```

### Frontend `.env`
Inside the `frontend/` folder, copy `.env.example` to `.env`:
```powershell
cd frontend
Copy-Item .env.example .env
```
Ensure `frontend/.env` contains:
```env
VITE_API_URL=http://localhost:5000/api
```

> **Important Security Note:** Never commit `.env` files or database passwords to GitHub. The `.gitignore` file already excludes `.env`.

---

## Step 5: How to Start the Backend

1. Make sure MongoDB is running (if using local MongoDB, start `mongod`; if using MongoDB Atlas, ensure your `MONGO_URI` in `backend/.env` is valid).
2. *(Optional)* Seed the Admin user once by running inside `backend/`:
   ```bash
   cd backend
   npm run seed:admin
   ```
3. Start the Express backend server inside `backend/`:
   ```bash
   npm start
   ```
   *(Or `npm run dev` for auto-restart on code edits).*
4. You should see:
   ```text
   MongoDB Connected: ...
   Sasta Safar backend server running on http://localhost:5000
   ```

---

## Step 6: How to Start the React Frontend

Open a **second terminal window**, navigate to `frontend/`, and start the Vite development server:
```bash
cd frontend
npm run dev
```
Open your browser and visit:
`http://localhost:5173`

---

## Step 7: How to Test APIs Using Postman

1. Open **Postman**.
2. **Health Check:**
   - `GET http://localhost:5000/api/health` -> Expect `200 OK` with `{ "status": "ok" }`.
3. **Register a Driver:**
   - `POST http://localhost:5000/api/auth/register`
   - Body (`raw` -> `JSON`):
     ```json
     {
       "name": "Rahul Sharma",
       "email": "rahul@example.com",
       "phone": "9876543210",
       "role": "driver",
       "password": "password123"
     }
     ```
4. **Login:**
   - `POST http://localhost:5000/api/auth/login`
   - Body (`raw` -> `JSON`):
     ```json
     {
       "identifier": "rahul@example.com",
       "password": "password123"
     }
     ```
   - Copy the `token` from the response.
5. **Post a Ride (Protected - Driver Token):**
   - `POST http://localhost:5000/api/rides`
   - Headers: `Authorization: Bearer <paste_driver_token>`
   - Body (`raw` -> `JSON`):
     ```json
     {
       "company": "Maruti Suzuki",
       "model": "Swift",
       "category": "Hatchback",
       "vehicleNumber": "UP 75 AB 1234",
       "seatingCapacity": 5,
       "fromDistrict": "Etawah",
       "toDistrict": "Delhi",
       "date": "2026-12-25",
       "time": "06:00",
       "distanceKm": 350,
       "totalSeats": 3,
       "pricePerSeat": 350
     }
     ```
6. **Search Rides (Public):**
   - `GET http://localhost:5000/api/rides/search?from=Etawah&to=Delhi`
7. **Register & Login a Traveller, then Book a Seat:**
   - `POST http://localhost:5000/api/bookings`
   - Headers: `Authorization: Bearer <traveller_token>`
   - Body:
     ```json
     {
       "rideId": "<ride_id_from_search>",
       "seatsBooked": 1,
       "passengerName": "Ankit Verma",
       "passengerPhone": "9812345678"
     }
     ```

---

## Step 8: How to Check Whether Data Is Being Saved in MongoDB

- **Using MongoDB Atlas:**
  1. Log in to [https://cloud.mongodb.com](https://cloud.mongodb.com).
  2. Click **Browse Collections** on your cluster.
  3. Select database **`sasta-safar`** and inspect collections: `users`, `vehicles`, `rides`, `bookings`, `notifications`, `reviews`, `complaints`.
- **Using MongoDB Compass (Local or Atlas):**
  1. Open **MongoDB Compass** and paste your `MONGO_URI`.
  2. Click **Connect** -> expand **`sasta-safar`** -> view documents in `users`, `rides`, `bookings`, etc.
  3. Refresh the web browser after creating a ride or booking — data remains visible because it is fetched directly from MongoDB.

---

## Step 9: How to Upload the Project to GitHub

1. Create a new empty repository on [GitHub](https://github.com/new) named `sasta-safar`.
2. Run these commands inside the root folder (`sasta-safar`):
   ```bash
   git init
   git status
   ```
   Verify that `backend/.env`, `frontend/.env`, and `node_modules/` are **not** listed (they are ignored by `.gitignore`).
3. Stage, commit, and push:
   ```bash
   git add .
   git commit -m "Upgrade Sasta Safar to full-stack MERN application"
   git branch -M main
   git remote add origin https://github.com/<your-username>/sasta-safar.git
   git push -u origin main
   ```

---

## Step 10: How to Deploy the Backend on Render

1. Go to [https://render.com](https://render.com) and sign in with GitHub.
2. Click **New +** -> **Web Service**.
3. Connect your `sasta-safar` GitHub repository.
4. Configure the service:
   - **Name:** `sasta-safar-api`
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
5. Add **Environment Variables** in Render (see Step 13 below).
6. Click **Create Web Service**. Once deployed, copy your Render backend URL, e.g.:
   `https://sasta-safar-api.onrender.com`
7. Test `https://sasta-safar-api.onrender.com/api/health` in your browser.

---

## Step 11: How to Deploy the Frontend on Vercel or Netlify

### Option A: Deploy on Vercel
1. Go to [https://vercel.com](https://vercel.com) and click **Add New... -> Project**.
2. Import your `sasta-safar` GitHub repository.
3. Configure:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add Environment Variable:
   - `VITE_API_URL` = `https://sasta-safar-api.onrender.com/api`
5. Click **Deploy**. Add a `vercel.json` inside `frontend/` if needed for client-side React Router refresh:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/" }]
   }
   ```

### Option B: Deploy on Netlify
1. Go to [https://app.netlify.com](https://app.netlify.com) and click **Add new site -> Import an existing project**.
2. Select your `sasta-safar` repository.
3. Configure:
   - **Base directory:** `frontend`
   - **Build command:** `npm run build`
   - **Publish directory:** `frontend/dist`
4. Under **Environment variables**, add:
   - `VITE_API_URL` = `https://sasta-safar-api.onrender.com/api`
5. For React Router fallback on Netlify, add `frontend/public/_redirects` containing:
   ```text
   /* /index.html 200
   ```
6. Click **Deploy site**.

---

## Step 12: How to Connect the Deployed Frontend with the Deployed Backend

1. Copy your deployed **Frontend URL** from Vercel or Netlify (for example `https://sasta-safar.vercel.app`).
2. Copy your deployed **Backend URL** from Render (for example `https://sasta-safar-api.onrender.com`).
3. In **Vercel / Netlify**, ensure `VITE_API_URL` is set to:
   ```text
   https://sasta-safar-api.onrender.com/api
   ```
   *(Trigger a redeploy if you changed `VITE_API_URL` after initial build, because Vite embeds `VITE_*` variables at build time).*
4. In **Render**, set `CLIENT_URL` to your exact frontend URL (no trailing slash):
   ```text
   https://sasta-safar.vercel.app
   ```
   Render will automatically restart with the updated CORS origin.

---

## Step 13: Environment Variables Checklist for Deployment

### Backend (Render Dashboard -> Environment)
| Key | Example Value | Required |
|---|---|---|
| `NODE_ENV` | `production` | Yes |
| `MONGO_URI` | `mongodb+srv://...` (MongoDB Atlas URI) | Yes |
| `JWT_SECRET` | Strong 32+ character random string | Yes |
| `JWT_EXPIRES_IN` | `7d` | Yes |
| `CLIENT_URL` | `https://your-frontend.vercel.app` | Yes |
| `RZP_KEY_ID` | Your Razorpay Key ID | Optional (Pending Integration if omitted) |
| `RZP_KEY_SECRET` | Your Razorpay Key Secret | Optional (Pending Integration if omitted) |

### Frontend (Vercel / Netlify Dashboard -> Environment Variables)
| Key | Example Value | Required |
|---|---|---|
| `VITE_API_URL` | `https://your-backend.onrender.com/api` | Yes |
