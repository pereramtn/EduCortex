
import mongoose from "mongoose";

const assignmentSubmissionSchema = new mongoose.Schema(
    {
        // Related assignment
        assignment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Assignment",
            required: true
        },

        // Student who submitted the assignment
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true
        },

        // Student's grade at submission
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

        // Original uploaded file name
        fileName: {
            type: String,
            required: true
        },

        // Saved file name on server
        storedFileName: {
            type: String,
            required: true
        },

        // File path
        filePath: {
            type: String,
            required: true
        },

        // Uploaded file type
        fileType: {
            type: String,
            enum: ["application/pdf", "application/zip"],
            required: true
        },

        // File size in bytes
        fileSize: {
            type: Number,
            required: true
        },

        // Submission date
        submittedAt: {
            type: Date,
            default: Date.now
        },

        // Admin marks
        marks: {
            type: Number,
            min: 0,
            max: 100,
            default: null
        },

        // Admin feedback
        feedback: {
            type: String,
            default: "",
            maxlength: 2000
        },

        // Admin who last evaluated the submission
        evaluatedBy: {
            type: String,
            default: ""
        },

        // Last evaluation date
        evaluatedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// One submission per student for each assignment.
// A student can update/replace their submission later
// using the same database record.
assignmentSubmissionSchema.index(
    {
        assignment: 1,
        student: 1
    },
    {
        unique: true
    }
);

// Grade-wise submission searches
assignmentSubmissionSchema.index({
    grade: 1,
    assignment: 1,
    submittedAt: -1
});

const AssignmentSubmission = mongoose.model(
    "AssignmentSubmission",
    assignmentSubmissionSchema
);

export default AssignmentSubmission;
