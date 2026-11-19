
import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true
        },

        studentName: {
            type: String,
            required: true
        },

        studentEmail: {
            type: String,
            required: true
        },

        grade: {
            type: String,
            required: true
        },

        amount: {
            type: Number,
            required: true,
            default: 3000
        },

        paymentMonth: {
            type: Number,
            required: true,
            min: 1,
            max: 12
        },

        paymentYear: {
            type: Number,
            required: true
        },

        paymentMethod: {
            type: String,
            enum: ["Bank Transfer", "Online Payment"],
            required: true
        },

        paymentStatus: {
            type: String,
            enum: ["Pending", "Approved", "Rejected"],
            default: "Pending"
        },

        receiptFile: {
            type: String,
            default: null
        },

        receiptOriginalName: {
            type: String,
            default: null
        },

        transactionId: {
            type: String,
            default: null
        },

        gatewayOrderId: {
            type: String,
            default: null
        },

        paymentDate: {
            type: Date,
            default: Date.now
        },

        approvedAt: {
            type: Date,
            default: null
        },

        adminNote: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
