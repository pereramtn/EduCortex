
import multer from "multer";
import path from "path";
import fs from "fs";

// =====================================
// ASSIGNMENT UPLOAD DIRECTORY
// =====================================

const uploadDirectory = path.join(
    process.cwd(),
    "uploads",
    "assignments"
);

// Automatically create folder if not exists
if (!fs.existsSync(uploadDirectory)) {
    fs.mkdirSync(uploadDirectory, {
        recursive: true
    });
}

// =====================================
// MULTER STORAGE CONFIGURATION
// =====================================

const storage = multer.diskStorage({

    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },

    filename: (req, file, cb) => {

        const extension = path.extname(file.originalname).toLowerCase();

        const uniqueName =
            `assignment-${Date.now()}-${Math.round(Math.random() * 1E9)}${extension}`;

        cb(null, uniqueName);
    }

});

// =====================================
// ALLOW PDF AND ZIP ONLY
// =====================================

const fileFilter = (req, file, cb) => {

    const allowedExtensions = [".pdf", ".zip"];

    const extension = path.extname(file.originalname).toLowerCase();

    const allowedMimeTypes = [
        "application/pdf",
        "application/zip",
        "application/x-zip-compressed",
        "application/octet-stream"
    ];

    if (
        allowedExtensions.includes(extension) &&
        allowedMimeTypes.includes(file.mimetype)
    ) {
        cb(null, true);
    } else {
        cb(
            new Error("Only PDF and ZIP files are allowed!"),
            false
        );
    }
};

// =====================================
// UPLOAD CONFIGURATION
// =====================================

const assignmentUpload = multer({

    storage: storage,

    fileFilter: fileFilter,

    limits: {
        fileSize: 10 * 1024 * 1024 // Maximum 10MB
    }

});

export default assignmentUpload;
