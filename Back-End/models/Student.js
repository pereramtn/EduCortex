
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const studentSchema = new mongoose.Schema(
    {
        // Personal Information
        fullName: {
            type: String,
            required: true,
            trim: true
        },

        dob: {
            type: Date,
            required: true
        },

        gender: {
            type: String,
            required: true,
            enum: ["Male", "Female"]
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        phone: {
            type: String,
            required: true,
            trim: true
        },

        address: {
            type: String,
            required: true,
            trim: true
        },

        // Education Information
        school: {
            type: String,
            required: true,
            trim: true
        },

        grade: {
            type: String,
            required: true
        },

        tuitionClass: {
            type: String,
            required: true
        },

        // Parent / Guardian Information
        guardian: {
            type: String,
            required: true,
            trim: true
        },

        guardianPhone: {
            type: String,
            required: true,
            trim: true
        },

        // Account Information
        password: {
            type: String,
            required: true,
            minlength: 8
        },

        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active"
        },

        // Password Reset Information
        resetPasswordToken: {
            type: String,
            default: null
        },

        resetPasswordExpires: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Hash password before saving
studentSchema.pre("save", async function () {
    if (!this.isModified("password")) {
        return;
    }

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

const Student = mongoose.model("Student", studentSchema);

export default Student;
