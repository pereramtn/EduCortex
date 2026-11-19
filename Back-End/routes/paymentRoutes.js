
import express from "express";
import fs from "fs";
import path from "path";
import multer from "multer";

import Payment from "../models/Payment.js";
import Student from "../models/Student.js";

import verifyAdminToken from "../middleware/adminAuthMiddleware.js";
import verifyStudentToken from "../middleware/authMiddleware.js";
import paymentUpload from "../middleware/paymentUpload.js";

const router = express.Router();

const MONTHLY_FEE = 3000;

// =====================================
// STUDENT - SUBMIT BANK TRANSFER
// =====================================

router.post(
    "/bank-transfer",
    verifyStudentToken,
    paymentUpload.single("receipt"),
    async (req, res) => {
        try {
            const { paymentMonth, paymentYear, transactionId } = req.body;

            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "Please upload your payment receipt."
                });
            }

            const month = Number(paymentMonth);
            const year = Number(paymentYear);

            if (
                !Number.isInteger(month) ||
                month < 1 ||
                month > 12 ||
                !Number.isInteger(year) ||
                year < 2020 ||
                year > 2100
            ) {
                fs.unlinkSync(req.file.path);

                return res.status(400).json({
                    success: false,
                    message: "Invalid payment month or year."
                });
            }

            const student = await Student.findById(req.studentId);

            if (!student) {
                fs.unlinkSync(req.file.path);

                return res.status(404).json({
                    success: false,
                    message: "Student not found."
                });
            }

            const existingPayment = await Payment.findOne({
                student: student._id,
                paymentMonth: month,
                paymentYear: year,
                paymentStatus: { $in: ["Pending", "Approved"] }
            });

            if (existingPayment) {
                fs.unlinkSync(req.file.path);

                return res.status(409).json({
                    success: false,
                    message: "A payment already exists for this month."
                });
            }

            const payment = await Payment.create({
                student: student._id,
                studentName: student.fullName,
                studentEmail: student.email,
                grade: student.grade,
                amount: MONTHLY_FEE,
                paymentMonth: month,
                paymentYear: year,
                paymentMethod: "Bank Transfer",
                paymentStatus: "Pending",
                receiptFile: req.file.path,
                receiptOriginalName: req.file.originalname,
                transactionId: transactionId || ""
            });

            res.status(201).json({
                success: true,
                message: "Bank transfer receipt submitted successfully.",
                payment
            });

        } catch (error) {
            console.error("Bank Transfer Error:", error);

            if (req.file && fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path);
            }

            res.status(500).json({
                success: false,
                message: "Failed to submit payment.",
                error: error.message
            });
        }
    }
);

// =====================================
// STUDENT - GET OWN PAYMENT HISTORY
// =====================================

router.get(
    "/my-payments",
    verifyStudentToken,
    async (req, res) => {
        try {
            const payments = await Payment.find({
                student: req.studentId
            }).sort({
                paymentYear: -1,
                paymentMonth: -1
            });

            res.status(200).json({
                success: true,
                payments
            });

        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Failed to load payment history."
            });
        }
    }
);

// =====================================
// ADMIN - GET ALL PAYMENTS
// =====================================

router.get(
    "/all",
    verifyAdminToken,
    async (req, res) => {
        try {
            const { status, grade, month, year } = req.query;

            const filter = {};

            if (status) filter.paymentStatus = status;
            if (grade) filter.grade = grade;
            if (month) filter.paymentMonth = Number(month);
            if (year) filter.paymentYear = Number(year);

            const payments = await Payment.find(filter)
                .populate("student", "fullName email grade")
                .sort({ createdAt: -1 });

            res.status(200).json({
                success: true,
                count: payments.length,
                payments
            });

        } catch (error) {
            console.error("Get Payments Error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to load payments."
            });
        }
    }
);

// =====================================
// ADMIN - PAYMENT STATISTICS
// =====================================

router.get(
    "/statistics",
    verifyAdminToken,
    async (req, res) => {
        try {
            const statistics = await Payment.aggregate([
                {
                    $group: {
                        _id: "$paymentStatus",
                        count: { $sum: 1 },
                        totalAmount: { $sum: "$amount" }
                    }
                }
            ]);

            const result = {
                totalPayments: 0,
                totalAmount: 0,
                pending: 0,
                approved: 0,
                rejected: 0
            };

            statistics.forEach(item => {
                result.totalPayments += item.count;

                if (item._id === "Pending") {
                    result.pending = item.count;
                }

                if (item._id === "Approved") {
                    result.approved = item.count;
                    result.totalAmount += item.totalAmount;
                }

                if (item._id === "Rejected") {
                    result.rejected = item.count;
                }
            });

            res.status(200).json({
                success: true,
                statistics: result
            });

        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Failed to load payment statistics."
            });
        }
    }
);

// =====================================
// ADMIN - VIEW PAYMENT RECEIPT
// =====================================

router.get(
    "/receipt/:id",
    verifyAdminToken,
    async (req, res) => {
        try {
            const payment = await Payment.findById(req.params.id);

            if (!payment || !payment.receiptFile) {
                return res.status(404).json({
                    success: false,
                    message: "Receipt not found."
                });
            }

            const receiptPath = path.resolve(payment.receiptFile);

            if (!fs.existsSync(receiptPath)) {
                return res.status(404).json({
                    success: false,
                    message: "Receipt file does not exist."
                });
            }

            res.sendFile(receiptPath);

        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Failed to open receipt."
            });
        }
    }
);

// =====================================
// ADMIN - APPROVE / REJECT PAYMENT
// =====================================

router.put(
    "/:id/status",
    verifyAdminToken,
    async (req, res) => {
        try {
            const { paymentStatus, adminNote } = req.body;

            if (!["Approved", "Rejected"].includes(paymentStatus)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid payment status."
                });
            }

            const payment = await Payment.findById(req.params.id);

            if (!payment) {
                return res.status(404).json({
                    success: false,
                    message: "Payment not found."
                });
            }

            payment.paymentStatus = paymentStatus;
            payment.adminNote = adminNote || "";
            payment.approvedAt =
                paymentStatus === "Approved" ? new Date() : null;

            await payment.save();

            res.status(200).json({
                success: true,
                message: `Payment ${paymentStatus.toLowerCase()} successfully.`,
                payment
            });

        } catch (error) {
            console.error("Update Payment Error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to update payment."
            });
        }
    }
);
// =====================================
// PAYMENT UPLOAD ERROR HANDLER
// =====================================

router.use((error, req, res, next) => {

    console.error("Payment Upload Error:", error);

    if (error instanceof multer.MulterError) {

        if (error.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                success: false,
                message: "Receipt file must be less than 5MB."
            });
        }

        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    if (
        error.message &&
        error.message.includes("Only JPG, PNG and PDF")
    ) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    next(error);
});

export default router;
