
import mongoose from "mongoose";

const noticeSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true,
            trim: true
        },

        category: {
            type: String,
            enum: [
                "Class Announcement",
                "Payment Reminder",
                "General Notice"
            ],
            default: "General Notice"
        },

        targetGrade: {
            type: String,
            default: "All"
        },

        isActive: {
            type: Boolean,
            default: true
        },

        createdBy: {
            type: String,
            default: "Admin"
        }
    },
    {
        timestamps: true
    }
);

const Notice = mongoose.model("Notice", noticeSchema);

export default Notice;
