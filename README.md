# DriverFlow - Driver Management & Vehicle Allocation Platform

A complete full-stack web application that connects vehicle owners and fleet managers with professional drivers. It provides a rich, dark-themed responsive dashboard for administrators, owners, and drivers to manage operations in real-time.

---

## 🚀 Key Features
- **Homepage Search & Filters:** Dynamic filtering of drivers by availability, vehicle type expertise, experience, and names.
- **Role-Based Portals:**
  - **Driver:** Register, upload driver's license proof, and toggle availability.
  - **Owner:** Register, add vehicles, and assign available drivers to owned vehicles.
  - **Admin:** Monitor platform metrics and approve/verify driver licenses.
- **Secure Authentication:** JWT-based protected routing and bcrypt password hashing.
- **File Uploads:** Local file storage utilizing Multer for profile photos and license proofs.

---

## 🛠️ Technology Stack
- **Frontend:** React.js (Vite), Tailwind CSS, Axios, React Router, Lucide Icons, Outfit Google Font.
- **Backend:** Node.js, Express.js framework, Multer middleware.
- **Database:** MongoDB, Mongoose ODM.

---

## 📋 Getting Started

### Prerequisites
Ensure you have the following installed on your machine:
- **Node.js** (v18.0.0 or higher)
- **MongoDB** (Local instance running on port 27017 or a MongoDB Atlas account)

---

## 🗄️ Database Setup

### Option 1: Local MongoDB (Recommended for quick testing)
By default, the backend is configured to connect to your local MongoDB service:
```
mongodb://127.0.0.1:27017/driver_booking
```
Ensure your local MongoDB service is running (e.g., using `get-service MongoDB` or starting it manually).

### Option 2: MongoDB Atlas (Cloud Hosting)
To host your database on the cloud:
1. Log in to your [MongoDB Atlas account](https://www.mongodb.com/cloud/atlas).
2. Create a new cluster and click **Connect**.
3. Under **Connect to your application**, copy the connection string. It should look like this:
   ```
   mongodb+srv://<username>:<password>@cluster0.mongodb.net/driver_booking?retryWrites=true&w=majority
   ```
4. Open the file `server/.env` and replace `MONGO_URI` with your connection string:
   ```env
   MONGO_URI=mongodb+srv://yourUsername:yourPassword@cluster0.mongodb.net/driver_booking?retryWrites=true&w=majority
   ```

---

## 💻 Running the Application

### 📦 Step 1: Install Dependencies
Open your terminal and run the installations for both the server and client.

**For Backend:**
```bash
cd server
npm install
```

**For Frontend:**
```bash
cd client
npm install --legacy-peer-deps
```

---

### ⚙️ Step 2: Start Services

#### 🔌 Run the Backend Server
From the root directory:
```bash
cd server
npm run dev
```
The server will boot on `http://localhost:5000`. You should see `MongoDB Connected: <host>` in the console.

#### 🎨 Run the React Frontend Client
From the root directory:
```bash
cd client
npm run dev
```
The Vite development server will boot on `http://localhost:5173`. Open this URL in your web browser.

---

## 🔐 Default Credentials for Testing

To make testing easier, use the following details to log in:

### 👑 Administrator Role
- **Role to Select:** Admin
- **Email:** `admin@driverplatform.com`
- **Password:** `admin123`

---

## 🔌 API Documentation Reference

### Authentication
- `POST /api/auth/login` - Log in user (Driver, Owner, Admin)
- `GET /api/auth/me` - Fetch details for the logged-in user session

### Drivers
- `POST /api/drivers` - Register a new driver (accepts profile photo and license document)
- `GET /api/drivers` - Fetch drivers list (supports query filters: `search`, `availability`, `vehicleType`, `minExperience`)
- `GET /api/drivers/:id` - Fetch single driver profile (populated with assigned vehicle)
- `PATCH /api/drivers/:id/availability` - Toggle driver availability state

### Owners & Vehicles
- `POST /api/owners` - Register an owner profile and configure their first fleet vehicle
- `GET /api/vehicles` - List registered vehicles (optionally filtered by `ownerId`)
- `POST /api/vehicles` - Register a new vehicle for the authenticated owner
- `POST /api/vehicles/:id/assign-driver` - Link/unlink a driver to a specific vehicle

### Admin Management
- `GET /api/admin/stats` - Pull aggregate system stats and pending license approvals queue
- `PATCH /api/admin/drivers/:id/verify` - Approve and verify a driver's credentials
