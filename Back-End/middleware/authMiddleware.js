
import jwt from "jsonwebtoken";

// =====================================
// VERIFY STUDENT TOKEN
// =====================================

const verifyStudentToken = (req, res, next) => {
    try {
        // Get token from request header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Student login required."
            });
        }

        // Extract token
        const token = authHeader.split(" ")[1];

        // Verify JWT token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Check student role and ID
        if (decoded.role !== "student" || !decoded.studentId) {
            return res.status(403).json({
                success: false,
                message: "Student account required."
            });
        }

        // Store logged-in student ID
        req.studentId = decoded.studentId;

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired student token. Please login again."
        });
    }
};

export default verifyStudentToken;
