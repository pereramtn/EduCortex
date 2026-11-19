
import express from "express";
import Notice from "../models/Notice.js";
import verifyAdminToken from "../middleware/adminAuthMiddleware.js";
import mongoose from "mongoose";
import verifyStudentToken from "../middleware/authMiddleware.js";

const router = express.Router();

// =====================================
// GET ALL NOTICES - ADMIN
// =====================================

router.get("/admin", verifyAdminToken, async (req, res) => {
    try {
        const notices = await Notice.find()
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            totalNotices: notices.length,
            notices
        });

    } catch (error) {
        console.error("Get Notices Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load notices."
        });
    }
});


// =====================================
// CREATE NOTICE - ADMIN
// =====================================

router.post("/admin", verifyAdminToken, async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            targetGrade,
            isActive
        } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                success: false,
                message: "Title and description are required."
            });
        }

        const newNotice = new Notice({
            title,
            description,
            category: category || "General Notice",
            targetGrade: targetGrade || "All",
            isActive: isActive !== undefined ? isActive : true,
            createdBy: "Admin"
        });

        await newNotice.save();

        return res.status(201).json({
            success: true,
            message: "Notice published successfully!",
            notice: newNotice
        });

    } catch (error) {
        console.error("Create Notice Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to publish notice."
        });
    }
});


// =====================================
// UPDATE NOTICE - ADMIN
// =====================================

router.put("/admin/:id", verifyAdminToken, async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            targetGrade,
            isActive
        } = req.body;

        const updatedNotice = await Notice.findByIdAndUpdate(
            req.params.id,
            {
                title,
                description,
                category,
                targetGrade,
                isActive
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedNotice) {
            return res.status(404).json({
                success: false,
                message: "Notice not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notice updated successfully!",
            notice: updatedNotice
        });

    } catch (error) {
        console.error("Update Notice Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update notice."
        });
    }
});


// =====================================
// DELETE NOTICE - ADMIN
// =====================================

router.delete("/admin/:id", verifyAdminToken, async (req, res) => {
    try {
        const deletedNotice = await Notice.findByIdAndDelete(
            req.params.id
        );

        if (!deletedNotice) {
            return res.status(404).json({
                success: false,
                message: "Notice not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notice deleted successfully!"
        });

    } catch (error) {
        console.error("Delete Notice Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete notice."
        });
    }
});


// =====================================
// GET NOTICES FOR LOGGED-IN STUDENT
// =====================================

router.get("/student", verifyStudentToken, async (req, res) => {
    try {
        // Validate student ID
        if (!mongoose.Types.ObjectId.isValid(req.studentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID."
            });
        }

        // Find logged-in student
        const student = await mongoose.connection
            .collection("students")
            .findOne({
                _id: new mongoose.Types.ObjectId(req.studentId)
            });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        if (!student.grade) {
            return res.status(400).json({
                success: false,
                message: "Student grade not found."
            });
        }

        // Normalize grade values
        const normalizeGrade = (grade) => {
            return String(grade)
                .trim()
                .replace(/^grade\s*/i, "")
                .toLowerCase();
        };

        const studentGrade = normalizeGrade(student.grade);

        // Get active notices
        const allNotices = await Notice.find({
            isActive: true
        }).sort({
            createdAt: -1
        });

        // Filter notices for this student's grade
        const studentNotices = allNotices.filter((notice) => {
            const noticeGrade = normalizeGrade(notice.targetGrade);

            return (
                noticeGrade === "all" ||
                noticeGrade === studentGrade
            );
        });

        return res.status(200).json({
            success: true,
            totalNotices: studentNotices.length,
            notices: studentNotices
        });

    } catch (error) {
        console.error("Student Notices Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load student notices."
        });
    }
});


export default router;
