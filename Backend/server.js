import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

import database_connection from './DataBase/db.js';
import userRouter from './Routes/user.js';
import movieRouter from './Routes/movie.js';
import dashboardRouter from './Routes/dashboard.js';
import otprouter from './Routes/otp.js';
import emailRouter from './Routes/email.js';
import blockRouter from './Routes/block.js';
import authrouter from './Routes/auth.js';
import collectorRouter from './Routes/collector.js';
import snackrouter from './Routes/snackRoutes.js';
import orderRouter from './Routes/snackOrderRoutes.js';
import { startAutoReminder, manualTriggerAutoReminder } from './middlewares/autoReminder.js';
import Campaignrouter from './Routes/campaignStatusRoute.js';
import snackRevenuerouter from './Routes/snacksRevenue.js';
import snackdistrubuterouter from './controller/snacksdistrubute.js';
import productrouter from './Routes/productRoutes.js';
import contactrouter from './Routes/contactRoutes.js';
import collectorRevenue from './Routes/collectorRevenue.routes.js';
import bookingRoutes from "./Routes/bookingRoute.js";
import adminrouter from './Routes/adminAuth.js';
import accountrouter from './Routes/accountRoutes.js';
import emailRegistrationRoutes from './Routes/emailRegistrationRoutes.js';
import forgotPasswordRoutes from './Routes/forgotPasswordRoutes.js';
import bookingrouter from './Routes/bookingRoutes.js';
import snackbookingrouter from './Routes/snacksbooking.js';
import apirouter from './Routes/revenue.js';
import checkInRouter from './Routes/checkInRoutes.js';
import { startLockCleanup } from './utils/cleanupLocks.js';
import { renewLock } from './controller/userDetailControl.js';

dotenv.config();
const app = express();
const port = process.env.PORT || 8005;

// ✅ Middleware setup
app.use(cors({
  origin: "*",
  methods: "GET,POST,PUT,DELETE,PATCH",
  allowedHeaders: "Content-Type,Authorization"
}));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// ✅ Static file serving
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads/movies')));
app.use("/uploads", express.static("uploads"));

// ✅ Routers
app.use('/snacks', snackrouter);
app.use('/snacksbooking', snackbookingrouter);
app.use('/snackdistrubute', snackdistrubuterouter);
app.use('/api', userRouter);
app.use('/movie', movieRouter);
app.use('/dashboard', dashboardRouter);
app.use('/auth', authrouter);
app.use('/otp', otprouter);
app.use('/booking', emailRouter);
app.use('/seats', blockRouter);
app.use('/collectors', collectorRouter);
app.use('/campaignmail', Campaignrouter);
app.use('/snacksorder', orderRouter);
app.use('/snacks-revenue', snackRevenuerouter);
app.use('/products', productrouter);
app.use('/contact', contactrouter);
app.use('/collectorrevenue', collectorRevenue);
app.use("/api/bookings", bookingRoutes);
app.use("/api/account", accountrouter);
app.use("/api/authemail", emailRegistrationRoutes);
app.use("/scanner", forgotPasswordRoutes);
app.use('/api/update', bookingrouter);
app.use('/api/checkin', checkInRouter);
app.use("/adminAuth", adminrouter);
app.use("/api/revenue", apirouter);

app.post('/api/renewLock', async (req, res) => {
  console.log("🔔 Direct /api/renewLock hit!");
  try {
    await renewLock(req, res);
  } catch (error) {
    console.error("❌ Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ✅ Also add a test route
app.get('/api/test-direct', (req, res) => {
  res.json({ message: "Direct test route working!" });
});

// ✅ Test route
app.get("/", (req, res) => res.send("Backend server running"));

// ✅ Manual trigger route
app.get("/test-reminder", async (req, res) => {
  try {
    await manualTriggerAutoReminder();
    res.send("✅ Test reminder job executed successfully");
  } catch (err) {
    console.error(err);
    res.status(500).send("❌ Test reminder failed");
  }
});

// ============================================
// ✅ FIXED: Connect database and start server
// ============================================
database_connection()
  .then(() => {
    console.log('✅ Database connected');
    
    // ✅ START LOCK CLEANUP JOB HERE
    startLockCleanup();
    
    // ✅ Start background jobs
    startAutoReminder();
    
    // ✅ Start server
    app.listen(port, () => {
      console.log(`🚀 Backend running at :${port}`);
    });
  })
  .catch((err) => {
    console.error('❌ Database connection failed:', err);
    process.exit(1);
  });

// ============================================
// ✅ Graceful shutdown (optional)
// ============================================
process.on('SIGTERM', () => {
  console.log('🛑 Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('🛑 Shutting down gracefully...');
  process.exit(0);
});