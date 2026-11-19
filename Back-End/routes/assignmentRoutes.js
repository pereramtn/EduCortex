
import express from "express";
import fs from "fs";

import assignmentUpload from "../middleware/assignmentUpload.js";

import Assignment from "../models/Assignment.js";
import AssignmentSubmission from "../models/AssignmentSubmission.js";
import Student from "../models/Student.js";

import verifyAdminToken from "../middleware/adminAuthMiddleware.js";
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
        console.error("File Cleanup Error:", error);
    }
};


// =====================================
// ADMIN - CREATE ASSIGNMENT
// POST /api/assignments/create
// =====================================

router.post("/create", verifyAdminToken, async (req, res) => {
    try {
        const {
            title,
            description,
            grade,
            assignmentDate,
            submissionDeadline
        } = req.body;

        if (
            !title ||
            !description ||
            !grade ||
            !assignmentDate ||
            !submissionDeadline
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required fields."
            });
        }

        if (new Date(submissionDeadline) < new Date(assignmentDate)) {
            return res.status(400).json({
                success: false,
                message: "Submission deadline cannot be before assignment date."
            });
        }

        const assignment = await Assignment.create({
            title,
            description,
            grade,
            assignmentDate,
            submissionDeadline,
            createdBy: req.adminEmail || "Admin"
        });

        res.status(201).json({
            success: true,
            message: "Assignment created successfully!",
            assignment
        });

    } catch (error) {
        console.error("Create Assignment Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create assignment.",
            error: error.message
        });
    }
});


// =====================================
// ADMIN - GET ALL ASSIGNMENTS
// GET /api/assignments/all
// =====================================

router.get("/all", verifyAdminToken, async (req, res) => {
    try {
        const assignments = await Assignment.find()
            .sort({ createdAt: -1 })
            .lean();

        const assignmentIds = assignments.map(item => item._id);

        const submissionCounts = await AssignmentSubmission.aggregate([
            {
                $match: {
                    assignment: { $in: assignmentIds }
                }
            },
            {
                $group: {
                    _id: "$assignment",
                    count: { $sum: 1 }
                }
            }
        ]);

        const countMap = new Map(
            submissionCounts.map(item => [
                item._id.toString(),
                item.count
            ])
        );

        const assignmentsWithCounts = assignments.map(item => ({
            ...item,
            submissionCount: countMap.get(item._id.toString()) || 0
        }));

        res.status(200).json({
            success: true,
            assignments: assignmentsWithCounts
        });

    } catch (error) {
        console.error("Get Assignments Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load assignments."
        });
    }
});


// =====================================
// STUDENT - GET ASSIGNMENTS FOR OWN GRADE
// GET /api/assignments/student
// =====================================

router.get("/student", verifyStudentToken, async (req, res) => {
    try {
        const student = await Student.findById(req.studentId)
            .select("fullName email grade");

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        const assignments = await Assignment.find({
            grade: student.grade
        }).sort({ assignmentDate: -1 });

        res.status(200).json({
            success: true,
            student: {
                fullName: student.fullName,
                grade: student.grade
            },
            assignments
        });

    } catch (error) {
        console.error("Student Assignments Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load student assignments."
        });
    }
});


// =====================================
// STUDENT - VIEW OWN SUBMISSIONS & MARKS
// GET /api/assignments/student/submissions
//
// IMPORTANT:
// Keep this route ABOVE /:id/submissions
// =====================================

router.get(
    "/student/submissions",
    verifyStudentToken,
    async (req, res) => {
        try {
            const submissions = await AssignmentSubmission.find({
                student: req.studentId
            })
                .populate(
                    "assignment",
                    "title description grade assignmentDate submissionDeadline"
                )
                .sort({ submittedAt: -1 });

            res.status(200).json({
                success: true,

                submissions: submissions.map(item => ({
                    _id: item._id,

                    assignment: item.assignment,

                    grade: item.grade,

                    fileName: item.fileName,

                    submittedAt: item.submittedAt,

                    marks: item.marks,

                    feedback: item.feedback,

                    evaluatedAt: item.evaluatedAt,

                    status: item.marks === null
                        ? "Pending"
                        : "Marked"
                }))
            });

        } catch (error) {
            console.error("Student Submission Results Error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to load submission results."
            });
        }
    }
);


// =====================================
// STUDENT - SUBMIT ASSIGNMENT
// POST /api/assignments/:assignmentId/submit
// =====================================

router.post(
    "/:assignmentId/submit",
    verifyStudentToken,

    (req, res, next) => {
        assignmentUpload.single("assignmentFile")(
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
    },

    async (req, res) => {
        try {
            const { assignmentId } = req.params;

            // Check uploaded file
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "Please select a PDF or ZIP file."
                });
            }

            // Find logged-in student
            const student = await Student.findById(req.studentId);

            if (!student) {
                removeUploadedFile(req.file.path);

                return res.status(404).json({
                    success: false,
                    message: "Student not found."
                });
            }

            // Find assignment
            const assignment = await Assignment.findById(assignmentId);

            if (!assignment) {
                removeUploadedFile(req.file.path);

                return res.status(404).json({
                    success: false,
                    message: "Assignment not found."
                });
            }

            // Check student's grade
            if (assignment.grade !== student.grade) {
                removeUploadedFile(req.file.path);

                return res.status(403).json({
                    success: false,
                    message: "This assignment is not available for your grade."
                });
            }

            // Check assignment status
            if (assignment.status !== "Active") {
                removeUploadedFile(req.file.path);

                return res.status(400).json({
                    success: false,
                    message: "This assignment is closed."
                });
            }

            // Check submission deadline
            const deadline = new Date(assignment.submissionDeadline);
            deadline.setUTCHours(23, 59, 59, 999);

            if (new Date() > deadline) {
                removeUploadedFile(req.file.path);

                return res.status(400).json({
                    success: false,
                    message: "Submission deadline has passed."
                });
            }

            // Normalize file type for database
            const extension = req.file.originalname
                .split(".")
                .pop()
                .toLowerCase();

            const fileType = extension === "pdf"
                ? "application/pdf"
                : "application/zip";

            // Check existing submission
            const existingSubmission =
                await AssignmentSubmission.findOne({
                    assignment: assignmentId,
                    student: req.studentId
                });

            let submission;

            if (existingSubmission) {
                // Keep old file path for cleanup
                const oldFilePath = existingSubmission.filePath;

                // Replace submission details
                existingSubmission.fileName = req.file.originalname;
                existingSubmission.storedFileName = req.file.filename;
                existingSubmission.filePath = req.file.path;
                existingSubmission.fileType = fileType;
                existingSubmission.fileSize = req.file.size;
                existingSubmission.submittedAt = new Date();

                // Reset previous marks after resubmission
                existingSubmission.marks = null;
                existingSubmission.feedback = "";
                existingSubmission.evaluatedBy = "";
                existingSubmission.evaluatedAt = null;

                submission = await existingSubmission.save();

                // Remove previous uploaded file
                if (oldFilePath && oldFilePath !== req.file.path) {
                    removeUploadedFile(oldFilePath);
                }

            } else {
                // Create new submission
                submission = await AssignmentSubmission.create({
                    assignment: assignmentId,
                    student: req.studentId,
                    grade: student.grade,
                    fileName: req.file.originalname,
                    storedFileName: req.file.filename,
                    filePath: req.file.path,
                    fileType: fileType,
                    fileSize: req.file.size,
                    submittedAt: new Date()
                });
            }

            res.status(201).json({
                success: true,
                message: "Assignment submitted successfully!",
                submission: {
                    _id: submission._id,
                    fileName: submission.fileName,
                    submittedAt: submission.submittedAt
                }
            });

        } catch (error) {
            // Remove newly uploaded file if saving fails
            if (req.file) {
                removeUploadedFile(req.file.path);
            }

            console.error("Assignment Submission Error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to submit assignment.",
                error: error.message
            });
        }
    }
);


// =====================================
// ADMIN - DOWNLOAD SUBMITTED FILE
// GET /api/assignments/submissions/:id/download
// =====================================

router.get(
    "/submissions/:id/download",
    verifyAdminToken,
    async (req, res) => {
        try {
            const submission = await AssignmentSubmission.findById(
                req.params.id
            );

            if (!submission) {
                return res.status(404).json({
                    success: false,
                    message: "Submission not found."
                });
            }

            // Check whether file exists
            if (
                !submission.filePath ||
                !fs.existsSync(submission.filePath)
            ) {
                return res.status(404).json({
                    success: false,
                    message: "Uploaded file not found on server."
                });
            }

            // Download file
            res.download(
                submission.filePath,
                submission.fileName,
                (error) => {
                    if (error) {
                        console.error("Download Error:", error);

                        if (!res.headersSent) {
                            res.status(500).json({
                                success: false,
                                message: "Failed to download file."
                            });
                        }
                    }
                }
            );

        } catch (error) {
            console.error("Download Submission Error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to download submission."
            });
        }
    }
);


// =====================================
// ADMIN - ADD / UPDATE STUDENT MARKS
// PUT /api/assignments/submissions/:id/marks
// =====================================

router.put(
    "/submissions/:id/marks",
    verifyAdminToken,
    async (req, res) => {
        try {
            const { marks, feedback } = req.body;

            // Validate marks
            if (
                marks === undefined ||
                marks === null ||
                marks === "" ||
                !Number.isFinite(Number(marks)) ||
                Number(marks) < 0 ||
                Number(marks) > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter valid marks between 0 and 100."
                });
            }

            // Find submission
            const submission = await AssignmentSubmission.findById(
                req.params.id
            );

            if (!submission) {
                return res.status(404).json({
                    success: false,
                    message: "Student submission not found."
                });
            }

            // Update marks and feedback
            submission.marks = Number(marks);
            submission.feedback = feedback || "";
            submission.evaluatedBy = req.adminEmail || "Admin";
            submission.evaluatedAt = new Date();

            await submission.save();

            res.status(200).json({
                success: true,
                message: "Marks and feedback saved successfully!",

                result: {
                    submissionId: submission._id,
                    marks: submission.marks,
                    feedback: submission.feedback,
                    evaluatedBy: submission.evaluatedBy,
                    evaluatedAt: submission.evaluatedAt
                }
            });

        } catch (error) {
            console.error("Save Marks Error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to save marks."
            });
        }
    }
);


// =====================================
// ADMIN - GET ASSIGNMENT SUBMISSIONS
// GET /api/assignments/:id/submissions
// =====================================

router.get("/:id/submissions", verifyAdminToken, async (req, res) => {
    try {
        const assignment = await Assignment.findById(req.params.id);

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found."
            });
        }

        const submissions = await AssignmentSubmission.find({
            assignment: req.params.id
        })
            .populate("student", "fullName email grade")
            .populate("assignment", "title grade")
            .sort({ submittedAt: -1 });

        res.status(200).json({
            success: true,
            assignment: {
                _id: assignment._id,
                title: assignment.title,
                grade: assignment.grade
            },
            submissions
        });

    } catch (error) {
        console.error("Get Submissions Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load submissions."
        });
    }
});


// =====================================
// ADMIN - ASSIGNMENT STATISTICS
// GET /api/assignments/statistics
// =====================================

router.get(
    "/statistics",
    verifyAdminToken,
    async (req, res) => {
        try {
            // Count all assignments
            const totalAssignments = await Assignment.countDocuments();

            // Count all student submissions
            const totalSubmissions =
                await AssignmentSubmission.countDocuments();

            // Count marked submissions
            const markedSubmissions =
                await AssignmentSubmission.countDocuments({
                    marks: { $ne: null }
                });

            // Count pending submissions
            const pendingSubmissions =
                await AssignmentSubmission.countDocuments({
                    marks: null
                });

            res.status(200).json({
                success: true,

                statistics: {
                    totalAssignments,
                    totalSubmissions,
                    markedSubmissions,
                    pendingSubmissions
                }
            });

        } catch (error) {
            console.error("Assignment Statistics Error:", error);

            res.status(500).json({
                success: false,
                message: "Failed to load assignment statistics."
            });
        }
    }
);


// =====================================
// ADMIN - EDIT ASSIGNMENT
// PUT /api/assignments/:id
// =====================================

router.put("/:id", verifyAdminToken, async (req, res) => {
    try {
        const {
            title,
            description,
            assignmentDate,
            submissionDeadline
        } = req.body;

        if (
            !title ||
            !description ||
            !assignmentDate ||
            !submissionDeadline
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required fields."
            });
        }

        if (new Date(submissionDeadline) < new Date(assignmentDate)) {
            return res.status(400).json({
                success: false,
                message: "Submission deadline cannot be before assignment date."
            });
        }

        const assignment = await Assignment.findByIdAndUpdate(
            req.params.id,
            {
                title,
                description,
                assignmentDate,
                submissionDeadline
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Assignment updated successfully!",
            assignment
        });

    } catch (error) {
        console.error("Update Assignment Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update assignment."
        });
    }
});


// =====================================
// ADMIN - DELETE ASSIGNMENT
// DELETE /api/assignments/:id
// =====================================

router.delete("/:id", verifyAdminToken, async (req, res) => {
    try {
        const assignment = await Assignment.findById(req.params.id);

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found."
            });
        }

        const submissionExists = await AssignmentSubmission.exists({
            assignment: assignment._id
        });

        if (submissionExists) {
            return res.status(400).json({
                success: false,
                message: "Cannot delete this assignment because students have already submitted their work."
            });
        }

        await Assignment.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: "Assignment deleted successfully!"
        });

    } catch (error) {
        console.error("Delete Assignment Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to delete assignment."
        });
    }
});

export default router;
