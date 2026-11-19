
import mongoose from "mongoose";

const classSchema = new mongoose.Schema(
    {
        grade: {
            type: String,
            required: true,
            enum: [
                "Grade 6",
                "Grade 7",
                "Grade 8",
                "Grade 9",
                "Grade 10",
                "Grade 11"
            ]
        },

        subject: {
            type: String,
            default: "ICT",
            required: true
        },

        classDate: {
            type: Date,
            required: true
        },

        startTime: {
            type: String,
            required: true
        },

        endTime: {
            type: String,
            required: true
        },

        location: {
            type: String,
            required: true
        },

        lecturer: {
            type: String,
            required: true
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate classes for the same grade and date
classSchema.index(
    { grade: 1, classDate: 1 },
    { unique: true }
);

const Class = mongoose.model("Class", classSchema);

export default Class;
