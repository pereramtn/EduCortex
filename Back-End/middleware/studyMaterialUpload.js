
import multer from "multer";
import path from "path";
import fs from "fs";

// =====================================
// STUDY MATERIAL UPLOAD DIRECTORY
// =====================================

const uploadDirectory = path.join(
    process.cwd(),
    "uploads",
    "study-materials"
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
            `study-material-${Date.now()}-${Math.round(Math.random() * 1E9)}${extension}`;

        cb(null, uniqueName);
    }

});

// =====================================
// ALLOW PDF AND VIDEO FILES
// =====================================

const fileFilter = (req, file, cb) => {

    const allowedExtensions = [
        ".pdf",
        ".mp4",
        ".webm",
        ".mov"
    ];

    const extension = path.extname(file.originalname).toLowerCase();

    const allowedMimeTypes = [
        "application/pdf",
        "video/mp4",
        "video/webm",
        "video/quicktime"
    ];

    if (
        allowedExtensions.includes(extension) &&
        allowedMimeTypes.includes(file.mimetype)
    ) {
        cb(null, true);
    } else {
        cb(
            new Error("Only PDF and video files (MP4, WebM, MOV) are allowed!"),
            false
        );
    }

};

// =====================================
// UPLOAD CONFIGURATION
// =====================================

const studyMaterialUpload = multer({

    storage: storage,

    fileFilter: fileFilter,

    limits: {
        fileSize: 100 * 1024 * 1024 // Maximum 100MB
    }

});

export default studyMaterialUpload;
