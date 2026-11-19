
import express from "express";
import Student from "../models/Student.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import verifyStudentToken from "../middleware/authMiddleware.js"
import verifyAdminToken from "../middleware/adminAuthMiddleware.js";
import {
    forgotPassword,
    resetPassword
} from "../controllers/passwordController.js";


const router = express.Router();

// Forgot Password Route
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);


// STUDENT REGISTRATION API

router.post("/register", async (req, res) => {
    try {
        const {
            fullName, dob, gender, email, phone, address,
            school, grade, tuitionClass, guardian,
            guardianPhone, password
        } = req.body;

        if (
            !fullName || !dob || !gender || !email ||
            !phone || !address || !school || !grade ||
            !tuitionClass || !guardian || !guardianPhone ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all required fields."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const existingStudent = await Student.findOne({
            email: email.trim().toLowerCase()
        });

        if (existingStudent) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered."
            });
        }

        const newStudent = new Student({
            fullName,
            dob,
            gender,
            email,
            phone,
            address,
            school,
            grade,
            tuitionClass,
            guardian,
            guardianPhone,
            password
        });

        await newStudent.save();

        res.status(201).json({
            success: true,
            message: "Student registered successfully!",
            student: {
                id: newStudent._id,
                fullName: newStudent.fullName,
                email: newStudent.email,
                status: newStudent.status
            }
        });

    } catch (error) {
        console.error("Registration Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered."
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        res.status(500).json({
            success: false,
            message: "Server error. Please try again."
        });
    }
});


// STUDENT LOGIN API

router.post("/login", async (req, res) => {

    try {

        // GET LOGIN DETAILS
        const { email, password } = req.body;

        // CHECK EMPTY FIELDS
        if (!email || !password) {

            return res.status(400).json({
                success: false,
                message: "Please enter email and password."
            });

        }

        // CHECK JWT SECRET
        if (!process.env.JWT_SECRET) {

            console.error("JWT_SECRET is missing in .env");

            return res.status(500).json({
                success: false,
                message: "Server configuration error."
            });

        }

        // FIND STUDENT BY EMAIL
        const student = await Student.findOne({
            email: email.trim().toLowerCase()
        });

        if (!student) {

            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });

        }

        // CHECK STUDENT STATUS
        if (student.status !== "Active") {

            return res.status(403).json({
                success: false,
                message: "Your account is inactive. Please contact the administrator."
            });

        }

        // COMPARE PASSWORD WITH HASHED PASSWORD
        const isPasswordCorrect = await bcrypt.compare(
            password,
            student.password
        );

        if (!isPasswordCorrect) {

            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });

        }

        // GENERATE JWT TOKEN
        const token = jwt.sign(

            {
                studentId: student._id.toString(),
                role: "student"
            },

            process.env.JWT_SECRET,

            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }

        );

        // SEND LOGIN SUCCESS RESPONSE
        return res.status(200).json({

            success: true,

            message: "Login successful!",

            token: token,

            student: {
                id: student._id,
                fullName: student.fullName,
                email: student.email,
                status: student.status
            }

        });

    } catch (error) {

        console.error("Login Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error. Please try again."
        });

    }

});

// ADMIN LOGIN API

router.post("/admin/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        // CHECK EMPTY FIELDS
        if (!email || !password) {

            return res.status(400).json({
                success: false,
                message: "Please enter admin email and password."
            });

        }

        // CHECK ADMIN ENVIRONMENT VARIABLES
        if (
            !process.env.ADMIN_EMAIL ||
            !process.env.ADMIN_PASSWORD_HASH ||
            !process.env.JWT_SECRET
        ) {

            console.error("Admin login configuration is missing.");

            return res.status(500).json({
                success: false,
                message: "Admin login configuration error."
            });

        }

        // CHECK ADMIN EMAIL
        const isEmailCorrect =
            email.trim().toLowerCase() ===
            process.env.ADMIN_EMAIL.trim().toLowerCase();

        if (!isEmailCorrect) {

            return res.status(401).json({
                success: false,
                message: "Invalid admin email or password."
            });

        }

        // CHECK ADMIN PASSWORD
        const isPasswordCorrect = await bcrypt.compare(
            password,
            process.env.ADMIN_PASSWORD_HASH
        );

        if (!isPasswordCorrect) {

            return res.status(401).json({
                success: false,
                message: "Invalid admin email or password."
            });

        }

        // GENERATE ADMIN JWT TOKEN
        const token = jwt.sign(

            {
                role: "admin",
                adminEmail: process.env.ADMIN_EMAIL
            },

            process.env.JWT_SECRET,

            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }

        );

        // LOGIN SUCCESS RESPONSE
        return res.status(200).json({

            success: true,

            message: "Admin login successful!",

            token: token,

            admin: {
                email: process.env.ADMIN_EMAIL,
                role: "admin"
            }

        });

    } catch (error) {

        console.error("Admin Login Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error. Please try again."
        });

    }

});


// GET LOGGED-IN STUDENT PROFILE

router.get("/profile", verifyStudentToken, async (req, res) => {

    try {

        // Find student using logged-in student ID
        const student = await Student.findById(req.studentId)
            .select("-password");

        // Check student availability
        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found!"
            });
        }

        // Send student registered details
        res.status(200).json({
            success: true,
            message: "Student profile loaded successfully!",
            student: student
        });

    } catch (error) {

        console.error("Profile Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load student profile."
        });

    }

});



// ADMIN - GET ALL STUDENTS

router.get("/all", verifyAdminToken, async (req, res) => {

    try {

        // Get all registered students
        // Exclude password field
        const students = await Student.find()
            .select("-password")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message: "Students loaded successfully!",
            totalStudents: students.length,
            students: students
        });

    } catch (error) {

        console.error("Get All Students Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load students."
        });

    }

});




export default router;

