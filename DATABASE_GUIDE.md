# 🗄️ WorkNest Database Setup & Management Guide

This guide explains how your database works in WorkNest, how to manage your data, and how to set up **MongoDB Atlas (Free Cloud Database)** for production deployment.

---

## 1. How Your Database Works in WorkNest

WorkNest uses **MongoDB** with **Mongoose ODM**.

### Current Local Setup
On your local machine, MongoDB is running locally as a Windows service on port `27017`.

- **Local URI:** `mongodb://127.0.0.1:27017/worknest`
- **Location in Code:** `server/config/db.js` and `server/.env`

When you start the server (`npm run dev` in `/server`), it connects automatically:
```
[MongoDB] Database connected: 127.0.0.1
[WorkNest Server] Running on http://localhost:5000 in development mode
```

---

## 2. Setting Up Cloud MongoDB Atlas (For Deployment)

When deploying WorkNest to the cloud (e.g. Render, Railway, or Vercel), you need a cloud-hosted database instead of localhost. **MongoDB Atlas provides a 100% Free Tier (M0 Sandbox with 512 MB storage).**

### Step-by-Step Atlas Setup (5 Minutes):

1. **Sign Up / Log In**:
   - Go to [https://www.mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) and register for a free account.

2. **Create a Free Cluster**:
   - Click **"Create a Database"**.
   - Choose the **M0 Free (Shared)** tier.
   - Select your preferred cloud provider (AWS) and closest region (e.g. Mumbai, Singapore, or US).
   - Click **"Create Deployment"**.

3. **Create Database User Credentials**:
   - Username: `worknest_admin` (or any username).
   - Password: Click **"Autogenerate Secure Password"** and **COPY IT** (you will need it in your connection string).
   - Click **"Create Database User"**.

4. **Configure IP Access (Network Whitelist)**:
   - Under **"Where would you like to connect from?"**, choose **"Allow Access from Anywhere"** (`0.0.0.0/0`).
   - *(This allows cloud hosting platforms like Render or Vercel to connect to your database without being blocked).*
   - Click **"Finish and Close"**.

5. **Get Your Connection String**:
   - Click the green **"Connect"** button next to your cluster.
   - Choose **"Drivers"** (Node.js).
   - Copy the connection URI string. It will look like this:
     ```
     mongodb+srv://worknest_admin:<password>@cluster0.abcde.mongodb.net/worknest?retryWrites=true&w=majority
     ```
   - Replace `<password>` with your actual database user password.

6. **Add to Your Server Configuration**:
   - **Local testing:** Paste the URI in `server/.env`:
     ```env
     MONGO_URI=mongodb+srv://worknest_admin:yourPassword@cluster0.abcde.mongodb.net/worknest?retryWrites=true&w=majority
     ```
   - **On Render / Railway / Heroku:** Add an environment variable named `MONGO_URI` with your connection string.

---

## 3. How to View and Manage Your Data

### Option A: MongoDB Compass (Desktop GUI — Recommended for Beginners)
MongoDB Compass is a free, visual desktop app for MongoDB:
1. Download and install **MongoDB Compass** from [https://www.mongodb.com/try/download/compass](https://www.mongodb.com/try/download/compass).
2. Open Compass.
3. Paste your connection URI:
   - For local: `mongodb://127.0.0.1:27017`
   - For Atlas: `mongodb+srv://worknest_admin:password@cluster0.xxx.mongodb.net`
4. Click **Connect**.
5. You can now visually view, edit, search, and delete users, projects, and tasks!

### Option B: MongoDB Atlas Web Dashboard
If using MongoDB Atlas:
1. Go to your Atlas dashboard.
2. Click **"Database"** -> **"Browse Collections"**.
3. You can see your `users`, `projects`, and `tasks` collections directly in your browser.

---

## 4. Current Database Models in WorkNest

All database schemas are cleanly located in `/server/models/`:

### 1. `User` (`server/models/User.js`)
- `name` (String, required)
- `email` (String, required, unique)
- `password` (String, hashed with bcrypt)
- `role` (String, default: "Developer")
- `avatar` (String URL)

### 2. `Project` (`server/models/Project.js`)
- `title` (String, required)
- `category` (String, e.g. "Web App", "Mobile App")
- `description` (String)
- `status` ("In Progress", "Completed", "On Hold")
- `priority` ("Urgent", "High", "Medium", "Low")
- `progress` (Number, 0 to 100)
- `dueDate` (String)
- `team` (Array of User ObjectIds)

### 3. `Task` (`server/models/Task.js`)
- `title` (String, required)
- `description` (String)
- `projectName` (String)
- `project` (ObjectId reference to Project)
- `status` ("To Do", "In Progress", "In Review", "Completed")
- `priority` ("Urgent", "High", "Medium", "Low")
- `assignee` (String / User reference)
- `dueDate` (String)

---

## 5. How to Add a New Field to a Model

Want to add a new field (e.g. `budget` to Project)?

1. Open `server/models/Project.js`.
2. Add the field:
   ```javascript
   budget: {
     type: Number,
     default: 0
   },
   ```
3. Update `createProject` in `server/controllers/projectController.js`:
   ```javascript
   const { title, category, description, dueDate, priority, progress, budget } = req.body;
   const project = await Project.create({
     title,
     category,
     description,
     dueDate,
     priority,
     progress,
     budget,
   });
   ```
4. Now your frontend forms can send `budget`! MongoDB handles schema updates automatically without requiring complex database migrations.

---

## 6. Deployment Checklist

When deploying to production (e.g. Render, Vercel, Railway):

- [ ] Set `NODE_ENV=production` in backend environment variables.
- [ ] Set `MONGO_URI` in backend environment variables with your Atlas URI.
- [ ] Set `JWT_SECRET` in backend environment variables to a secure random string.
- [ ] Set `CLIENT_URL` in backend environment variables to your deployed frontend URL (e.g. `https://worknest.vercel.app`).
- [ ] Set `VITE_API_URL` in frontend environment variables to your deployed backend URL (e.g. `https://worknest-api.onrender.com/api`).
