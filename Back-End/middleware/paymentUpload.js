
import multer from "multer";
import path from "path";
import fs from "fs";

// =====================================
// PAYMENT RECEIPT UPLOAD DIRECTORY
// =====================================

const uploadDirectory = path.join(
    process.cwd(),
    "uploads",
    "payments"
);

// Create folder automatically
if (!fs.existsSync(uploadDirectory)) {
    fs.mkdirSync(uploadDirectory, {
        recursive: true
    });
}

// =====================================
// MULTER STORAGE
// =====================================

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },

    filename: (req, file, cb) => {
        const uniqueName =
            "payment-" +
            Date.now() +
            "-" +
            Math.round(Math.random() * 1E9) +
            path.extname(file.originalname).toLowerCase();

        cb(null, uniqueName);
    }
});

// =====================================
// FILE VALIDATION
// =====================================

const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "application/pdf"
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(
            new Error("Only JPG, PNG and PDF receipts are allowed!"),
            false
        );
    }
};

// =====================================
// MULTER CONFIGURATION
// =====================================

const paymentUpload = multer({
    storage,
    fileFilter,

    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
    }
});

export default paymentUpload;
