# Smart E-Waste Collection and Management System

A comprehensive digital platform connecting users with efficient and eco-friendly e-waste disposal services. Now updated with advanced AI integrations, geospatial indexing, route optimizations, and conversational assistance.

---

## Key Features

1. **AI-Based E-Waste Classification (MobileNetV2)**
   - Upload device images and instantly get AI category predictions (Mobile, Laptop, Battery, Monitor, Keyboard, Printer, Other) with confidence ratings. Mapped from TensorFlow ImageNet predictions with visual filename heuristics fallback.

2. **E-Waste Value Prediction (Random Forest Regressor)**
   - Predicts resale and recycling value of devices based on category, brand, age, and condition using a trained Random Forest model.

3. **Geospatial Geo-Fencing & Collection Centers Map**
   - MongoDB 2dsphere indexing queries nearest recycling centers dynamically.
   - Live browser location integration.
   - Client-side geofencing triggers alert notifications if a user is within 1km of a dropoff center.

4. **Pickup Route Optimization (TSP Solver)**
   - Admins can select multiple pending/approved requests.
   - Computes the shortest pickup order sequence using a Travelling Salesperson (TSP) solver.
   - Map route visualizer uses the OSRM (OpenStreetMap) road routing API to display actual driving paths, distance, and ETA.

5. **AI Chatbot Helper (Gemini API & local KB)**
   - A floating conversational helper trained with e-waste guidelines, battery disposal instructions, and device preprocessing FAQs.
   - Built with Gemini API integration and an offline keyword-based FAQ fallback.

6. **Centralized Security**
   - Route-based in-memory rate-limiter, JWT protection, request validation schemas, and global error boundaries.

---

## Tech Stack

### Backend
- **Node.js & Express.js**
- **Python 3** (AI classifier and pricing model wrappers)
- **MongoDB** with Mongoose (2dsphere index enabled)
- **JWT Authentication**
- **Multer** for file uploads
- **Nodemailer** for email notifications

### Frontend
- **React.js**
- **Leaflet.js** (dynamic CDN map tiles, markers, & routes)
- **Axios** for API integrations
- **CSS** animations & glassmorphism components

---

## Installation & Setup

1. **Install all dependencies:**
   ```bash
   npm run install-all
   ```

2. **Configure Environment Variables:**
   Create a `.env` file in the root directory (based on `.env.example`):
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/ewaste
   JWT_SECRET=your-super-secret-jwt-key
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-email-app-password
   GEMINI_API_KEY=your-gemini-api-key
   ```
   *Note: If `GEMINI_API_KEY` is omitted, the chatbot will gracefully run using the offline FAQ rule-based fallback system.*

3. **Start MongoDB:**
   Ensure MongoDB is running locally on port 27017, or update the connection string in your `.env`.

4. **Initialize Admin and Seed Data:**
   ```bash
   # Create default admin user
   npm run init-admin
   
   # Seed collection centers and update user coordinates
   npm run seed
   ```

5. **Run the application:**
   ```bash
   npm run dev
   ```
   The application runs on:
   - Backend Server: `http://localhost:5000`
   - Frontend Client: `http://localhost:3000`

---

## Default Admin Credentials

After running `npm run init-admin`, you can login with:
- **Email:** `admin@ewaste.com`
- **Password:** `admin123`

---

## Project Structure

```
├── server/
│   ├── config/              # Multer, email, chatbot knowledge bases
│   ├── middleware/          # JWT auth, rate limiter
│   ├── models/              # User, Request, CollectionCenter, Route
│   ├── routes/              # Express API endpoints
│   ├── scripts/             # Admin init, DB seeders
│   ├── services/            # Python AI wrappers, Route TSP solver
│   └── index.js             # Main server entry
├── client/
│   ├── src/
│   │   ├── components/      # Navbar, Spinner, Chatbot Widget
│   │   ├── pages/           # Dashboards, CreateRequest, NearbyCenters
│   │   └── App.js           # Client routes
│   └── public/
└── uploads/                 # E-waste uploaded images
```
