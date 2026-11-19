
import mongoose from "mongoose";

const studyMaterialSchema = new mongoose.Schema({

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
        required: true,
        trim: true
    },

    materialType: {
        type: String,
        required: true,
        enum: ["PDF", "Video"]
    },

    fileName: {
        type: String,
        required: true
    },

    storedFileName: {
        type: String,
        required: true
    },

    filePath: {
        type: String,
        required: true
    },

    fileType: {
        type: String,
        required: true
    },

    fileSize: {
        type: Number,
        required: true
    },

    uploadedBy: {
        type: String,
        default: "Admin"
    }

}, {
    timestamps: true
});

const StudyMaterial = mongoose.model(
    "StudyMaterial",
    studyMaterialSchema
);

export default StudyMaterial;
