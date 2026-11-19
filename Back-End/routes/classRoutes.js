
import express from "express";
import jwt from "jsonwebtoken";

import Class from "../models/Class.js";
import Student from "../models/Student.js";

const router = express.Router();


// =====================================
// AUTHENTICATION MIDDLEWARE
// =====================================

function verifyToken(req, res, next) {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Access denied. Please login."
        });
    }

    const token = authHeader.split(" ")[1];

    try {

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.user = decoded;

        next();

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: "Invalid or expired token."
        });

    }
}


// =====================================
// ADMIN AUTHORIZATION
// =====================================

function verifyAdmin(req, res, next) {

    if (req.user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Admin access only."
        });
    }

    next();
}


// =====================================
// GET ALL CLASSES - ADMIN
// =====================================

router.get("/", verifyToken, verifyAdmin, async (req, res) => {

    try {

        const classes = await Class.find().sort({
            classDate: 1
        });

        res.status(200).json({
            success: true,
            classes
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });

    }

});


// =====================================
// ADD NEW CLASS - ADMIN
// =====================================

router.post("/", verifyToken, verifyAdmin, async (req, res) => {

    try {

        const {
            grade,
            subject,
            classDate,
            startTime,
            endTime,
            location,
            lecturer
        } = req.body;


        if (
            !grade ||
            !classDate ||
            !startTime ||
            !endTime ||
            !location ||
            !lecturer
        ) {

            return res.status(400).json({
                success: false,
                message: "Please fill all required fields."
            });

        }


        const newClass = new Class({

            grade,
            subject: subject || "ICT",
            classDate,
            startTime,
            endTime,
            location,
            lecturer

        });


        await newClass.save();


        res.status(201).json({
            success: true,
            message: "Class added successfully!",
            class: newClass
        });


    } catch (error) {

        if (error.code === 11000) {

            return res.status(409).json({
                success: false,
                message: "A class already exists for this grade and date."
            });

        }

        res.status(500).json({
            success: false,
            message: error.message
        });

    }

});


// =====================================
// UPDATE CLASS - ADMIN
// =====================================

router.put("/:id", verifyToken, verifyAdmin, async (req, res) => {

    try {

        const updatedClass = await Class.findByIdAndUpdate(

            req.params.id,

            req.body,

            {
                new: true,
                runValidators: true
            }

        );


        if (!updatedClass) {

            return res.status(404).json({
                success: false,
                message: "Class not found."
            });

        }


        res.status(200).json({
            success: true,
            message: "Class updated successfully!",
            class: updatedClass
        });


    } catch (error) {

        if (error.code === 11000) {

            return res.status(409).json({
                success: false,
                message: "A class already exists for this grade and date."
            });

        }

        res.status(500).json({
            success: false,
            message: error.message
        });

    }

});


// =====================================
// DELETE CLASS - ADMIN
// =====================================

router.delete("/:id", verifyToken, verifyAdmin, async (req, res) => {

    try {

        const deletedClass = await Class.findByIdAndDelete(
            req.params.id
        );


        if (!deletedClass) {

            return res.status(404).json({
                success: false,
                message: "Class not found."
            });

        }


        res.status(200).json({
            success: true,
            message: "Class deleted successfully!"
        });


    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });

    }

});


// =====================================
// GET CLASSES FOR LOGGED-IN STUDENT
// =====================================

router.get("/student/my-classes", verifyToken, async (req, res) => {

    try {

        if (req.user.role !== "student" || !req.user.studentId) {

            return res.status(403).json({
                success: false,
                message: "Student access only."
            });

        }


        // Get logged-in student details

        const student = await Student.findById(
            req.user.studentId
        ).select("fullName grade");


        if (!student) {

            return res.status(404).json({
                success: false,
                message: "Student not found."
            });

        }


        // Get only classes matching student's grade

        const classes = await Class.find({
            grade: student.grade
        }).sort({
            classDate: 1
        });


        res.status(200).json({

            success: true,

            student: {
                fullName: student.fullName,
                grade: student.grade
            },

            classes

        });


    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });

    }

});


export default router;
