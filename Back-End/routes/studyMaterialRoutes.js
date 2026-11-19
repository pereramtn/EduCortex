
import express from "express";
import fs from "fs";
import path from "path";

import StudyMaterial from "../models/StudyMaterial.js";
import studyMaterialUpload from "../middleware/studyMaterialUpload.js";
import verifyAdminToken from "../middleware/adminAuthMiddleware.js";
import Student from "../models/Student.js";
import verifyStudentToken from "../middleware/authMiddleware.js";

const router = express.Router();

// =====================================
// HELPER - SAFE FILE CLEANUP
// =====================================

const removeUploadedFile = (filePath) => {
    try {
        if (filePath && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch (error) {
        console.error("Study Material File Cleanup Error:", error);
    }
};

// =====================================
// HELPER - HANDLE FILE UPLOAD
// =====================================

const uploadMaterialFile = (req, res, next) => {
    studyMaterialUpload.single("materialFile")(
        req,
        res,
        (error) => {
            if (error) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            next();
        }
    );
};

// =====================================
// HELPER - GET MATERIAL TYPE
// =====================================

const getMaterialType = (fileName) => {
    const extension = path.extname(fileName).toLowerCase();

    return extension === ".pdf" ? "PDF" : "Video";
};

// =====================================
// ADMIN - UPLOAD STUDY MATERIAL
// POST /api/study-materials/upload
// =====================================

router.post(
    "/upload",
    verifyAdminToken,
    uploadMaterialFile,
    async (req, res) => {
        try {
            const {
                title,
                description,
                grade,
                subject
            } = req.body;

            if (!title || !description || !grade || !subject) {
                removeUploadedFile(req.file?.path);

                return res.status(400).json({
                    success: false,
                    message: "Please fill all required fields."
                });
            }

            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "Please select a PDF or video file."
                });
            }

            const materialType = getMaterialType(
                req.file.originalname
            );

            const material = await StudyMaterial.create({
                title: title.trim(),
                description: description.trim(),
                grade,
                subject: subject.trim(),
                materialType,
                fileName: req.file.originalname,
                storedFileName: req.file.filename,
                filePath: req.file.path,
                fileType: req.file.mimetype,
                fileSize: req.file.size,
                uploadedBy: req.adminEmail || "Admin"
            });

            res.status(201).json({
                success: true,
                message: "Study material uploaded successfully!",
                material
            });

        } catch (error) {
            removeUploadedFile(req.file?.path);

            console.error("Upload Study Material Error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to upload study material.",
                error: error.message
            });
        }
    }
);

// =====================================
// ADMIN - GET ALL STUDY MATERIALS
// GET /api/study-materials/all
// =====================================

router.get("/all", verifyAdminToken, async (req, res) => {
    try {
        const materials = await StudyMaterial.find()
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: materials.length,
            materials
        });

    } catch (error) {
        console.error("Get Study Materials Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load study materials."
        });
    }
});


// =====================================
// STUDENT - GET MATERIALS FOR OWN GRADE
// GET /api/study-materials/student
// =====================================

router.get(
    "/student",
    verifyStudentToken,
    async (req, res) => {
        try {
            const student = await Student.findById(
                req.studentId
            ).select("grade");

            if (!student) {
                return res.status(404).json({
                    success: false,
                    message: "Student not found."
                });
            }

            const materials = await StudyMaterial.find({
                grade: student.grade
            })
                .select(
                    "title description grade subject materialType fileName fileType fileSize createdAt"
                )
                .sort({ createdAt: -1 });

            res.status(200).json({
                success: true,
                grade: student.grade,
                count: materials.length,
                materials
            });

        } catch (error) {
            console.error(
                "Get Student Study Materials Error:",
                error
            );

            res.status(500).json({
                success: false,
                message: "Failed to load study materials."
            });
        }
    }
);


// =====================================
// STUDENT - PREVIEW / DOWNLOAD MATERIAL
// GET /api/study-materials/student/:id/download
// =====================================

router.get(
    "/student/:id/download",
    verifyStudentToken,
    async (req, res) => {
        try {
            const student = await Student.findById(
                req.studentId
            ).select("grade");

            if (!student) {
                return res.status(404).json({
                    success: false,
                    message: "Student not found."
                });
            }

            const material = await StudyMaterial.findOne({
                _id: req.params.id,
                grade: student.grade
            });

            if (!material) {
                return res.status(404).json({
                    success: false,
                    message: "Study material not found."
                });
            }

            if (
                !material.filePath ||
                !fs.existsSync(material.filePath)
            ) {
                return res.status(404).json({
                    success: false,
                    message: "Material file not found on server."
                });
            }

            res.setHeader(
                "Content-Type",
                material.fileType || "application/octet-stream"
            );

            res.setHeader(
                "Content-Disposition",
                `inline; filename="${encodeURIComponent(material.fileName)}"`
            );

            res.sendFile(
                path.resolve(material.filePath)
            );

        } catch (error) {
            console.error(
                "Student Material Download Error:",
                error
            );

            res.status(500).json({
                success: false,
                message: "Failed to load study material."
            });
        }
    }
);


// =====================================
// ADMIN - DOWNLOAD / PREVIEW MATERIAL
// GET /api/study-materials/:id/download
// =====================================

router.get(
    "/:id/download",
    verifyAdminToken,
    async (req, res) => {
        try {
            const material = await StudyMaterial.findById(
                req.params.id
            );

            if (!material) {
                return res.status(404).json({
                    success: false,
                    message: "Study material not found."
                });
            }

            if (
                !material.filePath ||
                !fs.existsSync(material.filePath)
            ) {
                return res.status(404).json({
                    success: false,
                    message: "Study material file not found on server."
                });
            }

            // Allow browser preview for PDF and video
            res.setHeader(
                "Content-Type",
                material.fileType || "application/octet-stream"
            );

            res.setHeader(
                "Content-Disposition",
                `inline; filename="${encodeURIComponent(material.fileName)}"`
            );

            res.sendFile(
                path.resolve(material.filePath),
                (error) => {
                    if (error) {
                        console.error(
                            "Preview Study Material Error:",
                            error
                        );

                        if (!res.headersSent) {
                            res.status(500).json({
                                success: false,
                                message: "Failed to preview study material."
                            });
                        }
                    }
                }
            );

        } catch (error) {
            console.error("Download Study Material Error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to load study material."
            });
        }
    }
);

// =====================================
// ADMIN - EDIT STUDY MATERIAL
// PUT /api/study-materials/:id
// =====================================

router.put(
    "/:id",
    verifyAdminToken,
    uploadMaterialFile,
    async (req, res) => {
        try {
            const {
                title,
                description,
                grade,
                subject
            } = req.body;

            if (!title || !description || !grade || !subject) {
                removeUploadedFile(req.file?.path);

                return res.status(400).json({
                    success: false,
                    message: "Please fill all required fields."
                });
            }

            const material = await StudyMaterial.findById(
                req.params.id
            );

            if (!material) {
                removeUploadedFile(req.file?.path);

                return res.status(404).json({
                    success: false,
                    message: "Study material not found."
                });
            }

            // Update text details
            material.title = title.trim();
            material.description = description.trim();
            material.grade = grade;
            material.subject = subject.trim();

            // Replace file only if a new file was uploaded
            if (req.file) {
                const oldFilePath = material.filePath;

                material.materialType = getMaterialType(
                    req.file.originalname
                );

                material.fileName = req.file.originalname;
                material.storedFileName = req.file.filename;
                material.filePath = req.file.path;
                material.fileType = req.file.mimetype;
                material.fileSize = req.file.size;

                await material.save();

                // Delete old file after successful update
                if (oldFilePath && oldFilePath !== req.file.path) {
                    removeUploadedFile(oldFilePath);
                }

            } else {
                await material.save();
            }

            res.status(200).json({
                success: true,
                message: "Study material updated successfully!",
                material
            });

        } catch (error) {
            removeUploadedFile(req.file?.path);

            console.error("Update Study Material Error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to update study material.",
                error: error.message
            });
        }
    }
);

// =====================================
// ADMIN - DELETE STUDY MATERIAL
// DELETE /api/study-materials/:id
// =====================================

router.delete(
    "/:id",
    verifyAdminToken,
    async (req, res) => {
        try {
            const material = await StudyMaterial.findById(
                req.params.id
            );

            if (!material) {
                return res.status(404).json({
                    success: false,
                    message: "Study material not found."
                });
            }

            const filePath = material.filePath;

            await StudyMaterial.findByIdAndDelete(req.params.id);

            // Remove uploaded file from server
            removeUploadedFile(filePath);

            res.status(200).json({
                success: true,
                message: "Study material deleted successfully!"
            });

        } catch (error) {
            console.error("Delete Study Material Error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to delete study material."
            });
        }
    }
);

export default router;
