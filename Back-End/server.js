import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";

import studentRoutes from "./routes/studentRoutes.js";
import classRoutes from "./routes/classRoutes.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import assignmentRoutes from "./routes/assignmentRoutes.js";
import studyMaterialRoutes from "./routes/studyMaterialRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import noticeRoutes from "./routes/noticeRoutes.js";

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Student Registration Routes
app.use("/api/students", studentRoutes);

// Class Routes
app.use("/api/classes", classRoutes);

// Attendance Routes
app.use("/api/attendance", attendanceRoutes);

// Assignment Routes
app.use("/api/assignments", assignmentRoutes);

// Payment Routes
app.use("/api/payments", paymentRoutes);

// Study Material Routes
app.use("/api/study-materials", studyMaterialRoutes);

// Notice Routes
app.use("/api/notices", noticeRoutes);



// Home route
app.get("/", (req, res) => {
    res.send("Edu Cortex Backend is Running!");
});

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Atlas Connected Successfully!");

        app.listen(process.env.PORT || 5000, () => {
            console.log("Server running on port 5000");
        });
    })
    .catch((error) => {
        console.error("MongoDB Connection Failed:", error.message);
    });