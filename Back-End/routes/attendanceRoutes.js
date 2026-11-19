import express from "express";
import mongoose from "mongoose";

import Attendance from "../models/Attendance.js";
import Student from "../models/Student.js";
import verifyAdminToken from "../middleware/adminAuthMiddleware.js";
import verifyStudentToken from "../middleware/authMiddleware.js";

const router = express.Router();

// =====================================
// ADMIN - SAVE ATTENDANCE
// =====================================

router.post("/save", verifyAdminToken, async (req, res) => {
    try {
        const {
            grade,
            subject,
            attendanceDate,
            classTime,
            records
        } = req.body;

        // Validate required fields
        if (!grade || !subject || !attendanceDate || !Array.isArray(records)) {
            return res.status(400).json({
                success: false,
                message: "Please provide grade, subject, date and attendance records."
            });
        }

        if (records.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No attendance records provided."
            });
        }

        // Validate date
        if (
            typeof attendanceDate !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(attendanceDate)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance date. Use YYYY-MM-DD format."
            });
        }

        const date = new Date(`${attendanceDate}T00:00:00.000Z`);

        if (Number.isNaN(date.getTime()) ||
            date.toISOString().slice(0, 10) !== attendanceDate) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance date."
            });
        }

        // Validate student records
        const studentIds = records.map(record => record.studentId);

        if (
            records.some(record =>
                !record.studentId ||
                !mongoose.Types.ObjectId.isValid(record.studentId) ||
                !["Present", "Absent"].includes(record.status)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID or attendance status."
            });
        }

        // Prevent duplicate student records
        if (new Set(studentIds).size !== studentIds.length) {
            return res.status(400).json({
                success: false,
                message: "Duplicate student records found."
            });
        }

        // Check whether students exist in the selected grade
        const students = await Student.find({
            _id: { $in: studentIds },
            grade: grade
        }).select("_id");

        if (students.length !== studentIds.length) {
            return res.status(400).json({
                success: false,
                message: "Some students do not exist or do not belong to the selected grade."
            });
        }

        // Prepare attendance records
        const attendanceRecords = records.map(record => ({
            student: record.studentId,
            status: record.status
        }));

        // Save new attendance or update existing attendance
        const attendance = await Attendance.findOneAndUpdate(
            {
                grade,
                subject,
                attendanceDate: date
            },
            {
                $set: {
                    grade,
                    subject,
                    attendanceDate: date,
                    classTime: classTime || "",
                    records: attendanceRecords
                }
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        );

        return res.status(200).json({
            success: true,
            message: "Attendance saved successfully!",
            attendance
        });

    } catch (error) {
        console.error("Save Attendance Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to save attendance."
        });
    }
});


 // =====================================
// STUDENT - GET MY ATTENDANCE
// =====================================


router.get("/my-attendance", verifyStudentToken, async (req, res) => {
    try {
        // Get attendance records for logged-in student only
        const attendances = await Attendance.find({
            "records.student": req.studentId
        })
        .sort({ attendanceDate: -1 });

        // Prepare only this student's records
        const myAttendance = [];

        attendances.forEach((attendance) => {
            const studentRecord = attendance.records.find(
                (record) =>
                    record.student.toString() === req.studentId
            );

            if (studentRecord) {
                myAttendance.push({
                    attendanceDate: attendance.attendanceDate,
                    grade: attendance.grade,
                    subject: attendance.subject,
                    classTime: attendance.classTime,
                    status: studentRecord.status
                });
            }
        });

        return res.status(200).json({
            success: true,
            message: "Student attendance loaded successfully!",
            totalRecords: myAttendance.length,
            attendance: myAttendance
        });

    } catch (error) {
        console.error("Get Student Attendance Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load student attendance."
        });
    }
});


export default router;