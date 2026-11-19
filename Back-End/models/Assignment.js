
import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema(
    {
        // Assignment title
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        // Assignment description and instructions
        description: {
            type: String,
            required: true,
            trim: true,
            maxlength: 5000
        },

        // Assignment grade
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

        // Assignment created / assigned date
        assignmentDate: {
            type: Date,
            required: true
        },

        // Final submission date
        submissionDeadline: {
            type: Date,
            required: true
        },

        // Admin who created the assignment
        createdBy: {
            type: String,
            default: "Admin"
        },

        // Assignment status
        status: {
            type: String,
            enum: ["Active", "Closed"],
            default: "Active"
        }
    },
    {
        timestamps: true
    }
);

// Improve grade-wise assignment searches
assignmentSchema.index({
    grade: 1,
    assignmentDate: -1
});

const Assignment = mongoose.model(
    "Assignment",
    assignmentSchema
);

export default Assignment;
