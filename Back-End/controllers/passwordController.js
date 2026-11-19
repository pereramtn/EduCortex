import crypto from "crypto";
import Student from "../models/Student.js";
import nodemailer from "nodemailer";

// FORGOT PASSWORD

export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Please enter your registered email."
            });
        }

        const student = await Student.findOne({
            email: email.trim().toLowerCase()
        });

        // Avoid revealing whether an account exists
        const message =
            "If an account exists with this email, a password reset link will be sent.";

        if (!student) {
            return res.status(200).json({
                success: true,
                message
            });
        }

        // Generate secure reset token
        const resetToken = crypto.randomBytes(32).toString("hex");

        const hashedToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        student.resetPasswordToken = hashedToken;

        // Token expires in 15 minutes
        student.resetPasswordExpires =
            Date.now() + 15 * 60 * 1000;

        await student.save();

        const transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_APP_PASSWORD
            }
        });

        const resetURL =
            `${process.env.FRONTEND_URL}/reset-password.html?token=${resetToken}`;

        await transporter.sendMail({
            from: `"Edu Cortex" <${process.env.EMAIL_USER}>`,
            to: student.email,
            subject: "Edu Cortex - Password Reset",
            html: `
                <div style="font-family:Arial,sans-serif;padding:25px;color:#25435F;">
                    <h2 style="color:#F87800;">Edu Cortex</h2>

                    <h3>Password Reset Request</h3>

                    <p>Hello ${student.fullName},</p>

                    <p>
                        We received a request to reset your Edu Cortex
                        account password.
                    </p>

                    <p>
                        Click the button below to create a new password.
                    </p>

                    <a href="${resetURL}"
                       style="display:inline-block;background:#F87800;
                       color:white;padding:12px 25px;
                       text-decoration:none;border-radius:6px;">
                       Reset Password
                    </a>

                    <p>This link expires in 15 minutes.</p>

                    <p>If you did not request this, please ignore this email.</p>

                    <p>Edu Cortex Team</p>
                </div>
            `
        });

        return res.status(200).json({
            success: true,
            message
        });

    } catch (error) {
        console.error("Forgot Password Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to send password reset email. Please try again."
        });
    }
};


// RESET PASSWORD

export const resetPassword = async (req, res) => {
    try {
        const { token, password } = req.body;

        if (!token || !password) {
            return res.status(400).json({
                success: false,
                message: "Token and new password are required."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const student = await Student.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() }
        });

        if (!student) {
            return res.status(400).json({
                success: false,
                message: "Reset link is invalid or expired."
            });
        }

        // Password will be hashed by Student.js pre-save middleware
        student.password = password;

        student.resetPasswordToken = null;
        student.resetPasswordExpires = null;

        await student.save();

        return res.status(200).json({
            success: true,
            message: "Password reset successfully. Please login with your new password."
        });

    } catch (error) {
        console.error("Reset Password Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to reset password."
        });
    }
};