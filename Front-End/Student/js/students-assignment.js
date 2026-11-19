
document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // CONFIGURATION
    // =====================================

    const API_URL = "http://localhost:5000/api/assignments";

    const studentToken =
        localStorage.getItem("studentToken") ||
        sessionStorage.getItem("studentToken");

    let assignments = [];
    let submissions = [];

    // =====================================
    // ELEMENTS
    // =====================================

    const studentNameElement = document.getElementById("topStudentName");
    const studentGradeElement = document.getElementById("studentGrade");

    const assignmentList = document.getElementById("assignmentList");
    const submissionHistory = document.getElementById("submissionHistory");

    const submissionModal = document.getElementById("submissionModal");
    const feedbackModal = document.getElementById("feedbackModal");

    const submissionForm = document.getElementById("submissionForm");
    const assignmentFile = document.getElementById("assignmentFile");
    const fileNames = document.getElementById("fileNames");
    const submitBtn = document.getElementById("submitBtn");

    // =====================================
    // AUTHENTICATION CHECK
    // =====================================

    if (!studentToken) {

        Swal.fire({
            icon: "warning",
            title: "Login Required",
            text: "Please login to access your assignments."
        }).then(() => {
            window.location.href = "login.html";
        });

        return;
    }

    // =====================================
    // API REQUEST
    // =====================================

    async function apiRequest(endpoint, options = {}) {

        const response = await fetch(`${API_URL}${endpoint}`, {

            ...options,

            headers: {
                Authorization: `Bearer ${studentToken}`,
                ...(options.headers || {})
            }

        });

        let data;

        try {
            data = await response.json();
        } catch {
            throw new Error("Invalid server response.");
        }

        if (!response.ok || data.success === false) {
            throw new Error(data.message || "Something went wrong.");
        }

        return data;
    }

    // =====================================
    // ESCAPE HTML
    // =====================================

    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, char => {

            const characters = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return characters[char];
        });
    }

    // =====================================
    // DATE FORMATTING
    // =====================================

    function formatDate(dateValue) {

        if (!dateValue) return "-";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) return "-";

        return date.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    // Backend checks the deadline through the end
    // of the deadline date.
    function isPastDue(dateValue) {

        if (!dateValue) return false;

        const deadline = new Date(dateValue);

        if (Number.isNaN(deadline.getTime())) return false;

        deadline.setHours(23, 59, 59, 999);

        return new Date() > deadline;
    }

    // =====================================
    // GET SUBMISSION FOR ASSIGNMENT
    // =====================================

    function getSubmission(assignmentId) {

        return submissions.find(item => {

            const submittedAssignmentId =
                item.assignment?._id ||
                item.assignment;

            return String(submittedAssignmentId) === String(assignmentId);

        });
    }

    // =====================================
    // LOAD ASSIGNMENTS AND SUBMISSIONS
    // =====================================

    async function loadPageData() {

        assignmentList.innerHTML = `
            <div class="loading-message">
                <i class="fas fa-spinner fa-spin"></i>
                Loading assignments...
            </div>
        `;

        try {

            const [assignmentData, submissionData] = await Promise.all([

                apiRequest("/student"),

                apiRequest("/student/submissions")

            ]);

            assignments = assignmentData.assignments || [];

            submissions = submissionData.submissions || [];

            if (assignmentData.student) {

                studentNameElement.textContent =
                    assignmentData.student.fullName || "Student";

                studentGradeElement.textContent =
                    assignmentData.student.grade || "";

            }

            // Preserve existing name if API name is not available
            if (
                !assignmentData.student?.fullName &&
                localStorage.getItem("studentName")
            ) {
                studentNameElement.textContent =
                    localStorage.getItem("studentName");
            }

            updateSummary();
            displayAssignments();
            displaySubmissionHistory();

        } catch (error) {

            console.error("Assignment Loading Error:", error);

            assignmentList.innerHTML = `
                <div class="error-message">
                    <i class="fas fa-exclamation-circle"></i>
                    <p>${escapeHTML(error.message)}</p>
                    <button onclick="location.reload()">
                        Try Again
                    </button>
                </div>
            `;

            submissionHistory.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-row">
                        Unable to load submission history.
                    </td>
                </tr>
            `;

            if (
                error.message.toLowerCase().includes("token") ||
                error.message.toLowerCase().includes("login") ||
                error.message.toLowerCase().includes("expired")
            ) {
                Swal.fire({
                    icon: "warning",
                    title: "Session Expired",
                    text: "Please login again."
                }).then(() => {
                    window.location.href = "login.html";
                });
            }

        }

    }

    // =====================================
    // UPDATE SUMMARY CARDS
    // =====================================

    function updateSummary() {

        const submittedCount = assignments.filter(assignment =>
            getSubmission(assignment._id)
        ).length;

        const pendingCount = assignments.filter(assignment =>
            !getSubmission(assignment._id) &&
            !isPastDue(assignment.submissionDeadline)
        ).length;

        const feedbackCount = submissions.filter(item =>
            item.marks != null ||
            (item.feedback && item.feedback.trim() !== "")
        ).length;

        document.getElementById("totalAssignments").textContent =
            assignments.length;

        document.getElementById("pendingAssignments").textContent =
            pendingCount;

        document.getElementById("submittedAssignments").textContent =
            submittedCount;

        document.getElementById("feedbackCount").textContent =
            feedbackCount;
    }

    // =====================================
    // DISPLAY ASSIGNMENTS
    // =====================================

    function displayAssignments() {

        assignmentList.innerHTML = "";

        if (assignments.length === 0) {

            assignmentList.innerHTML = `
                <div class="empty-message">
                    <i class="fas fa-folder-open"></i>
                    <h3>No Assignments Available</h3>
                    <p>Your grade does not have any assignments yet.</p>
                </div>
            `;

            return;
        }

        assignments.forEach(assignment => {

            const submission = getSubmission(assignment._id);

            const deadlinePassed =
                isPastDue(assignment.submissionDeadline);

            const assignmentClosed =
                assignment.status === "Closed";

            const canSubmit =
                !assignmentClosed && !deadlinePassed;

            let statusText = "Pending";
            let statusClass = "status-pending";

            if (submission) {

                statusText = "Submitted";
                statusClass = "status-submitted";

            } else if (assignmentClosed || deadlinePassed) {

                statusText = "Deadline Passed";
                statusClass = "status-closed";

            }

            let actionButtons = "";

            if (canSubmit) {

                actionButtons = `
                    <button
                        class="upload-btn"
                        data-submit-id="${escapeHTML(assignment._id)}">

                        <i class="fas fa-upload"></i>

                        ${submission ? "Resubmit Assignment" : "Submit Assignment"}

                    </button>
                `;

            } else {

                actionButtons = `
                    <button class="upload-btn" disabled>
                        <i class="fas fa-lock"></i>
                        Submission Closed
                    </button>
                `;

            }

            if (
                submission &&
                (
                    submission.marks !== null ||
                    (submission.feedback && submission.feedback.trim() !== "")
                )
            ) {

                actionButtons += `
                    <button
                        class="view-feedback-btn"
                        data-feedback-id="${escapeHTML(submission._id)}">

                        <i class="fas fa-comment-dots"></i>
                        View Feedback

                    </button>
                `;
            }

            const card = document.createElement("div");

            card.className = "assignment-card";

            card.innerHTML = `

                <div class="assignment-top">

                    <div class="assignment-icon">
                        <i class="fas fa-file-alt"></i>
                    </div>

                    <span class="assignment-status ${statusClass}">
                        ${statusText}
                    </span>

                </div>

                <h3>${escapeHTML(assignment.title)}</h3>

                <p class="assignment-subject">
                    ${escapeHTML(assignment.grade || "Assignment")}
                </p>

                <p class="assignment-description">
                    ${escapeHTML(assignment.description)}
                </p>

                <div class="assignment-info">

                    <div class="info-item">
                        <i class="fas fa-calendar-alt"></i>
                        Assignment Date

                        <strong>
                            ${formatDate(assignment.assignmentDate)}
                        </strong>
                    </div>

                    <div class="info-item">
                        <i class="fas fa-clock"></i>
                        Submission Deadline

                        <strong>
                            ${formatDate(assignment.submissionDeadline)}
                        </strong>
                    </div>

                </div>

                ${submission
                    ? `
                        <div class="submission-info">
                            <i class="fas fa-check-circle"></i>
                            Submitted on ${formatDate(submission.submittedAt)}
                        </div>
                    `
                    : ""
                }

                <div class="assignment-actions">
                    ${actionButtons}
                </div>

            `;

            assignmentList.appendChild(card);

        });

        // Submit button events
        document.querySelectorAll("[data-submit-id]").forEach(button => {

            button.addEventListener("click", function () {

                openSubmissionModal(this.dataset.submitId);

            });

        });

        // Feedback button events
        document.querySelectorAll("[data-feedback-id]").forEach(button => {

            button.addEventListener("click", function () {

                openFeedbackModal(this.dataset.feedbackId);

            });

        });

    }

    // =====================================
    // OPEN SUBMISSION MODAL
    // =====================================

    function openSubmissionModal(assignmentId) {

        const assignment = assignments.find(item =>
            String(item._id) === String(assignmentId)
        );

        if (!assignment) return;

        if (
            assignment.status === "Closed" ||
            isPastDue(assignment.submissionDeadline)
        ) {

            Swal.fire({
                icon: "warning",
                title: "Submission Closed",
                text: "The submission deadline has passed."
            });

            return;
        }

        // Reset form first
        submissionForm.reset();

        fileNames.textContent = "No file selected";

        // Set assignment details AFTER reset
        document.getElementById("assignmentId").value =
            assignment._id;

        document.getElementById("modalAssignmentTitle").textContent =
            assignment.title;

        document.getElementById("modalAssignmentDescription").textContent =
            assignment.description;

        document.getElementById("modalDeadline").textContent =
            formatDate(assignment.submissionDeadline);

        const existingSubmission = getSubmission(assignment._id);

        submitBtn.innerHTML = existingSubmission
            ? '<i class="fas fa-sync-alt"></i> Resubmit Assignment'
            : '<i class="fas fa-paper-plane"></i> Submit Assignment';

        submissionModal.classList.add("show");
    }
    // =====================================
    // CLOSE SUBMISSION MODAL
    // =====================================

    function closeSubmissionModal() {

        submissionModal.classList.remove("show");

        submissionForm.reset();

        fileNames.textContent = "No file selected";

    }

    document.getElementById("closeModal")
        .addEventListener("click", closeSubmissionModal);

    // =====================================
    // FILE VALIDATION
    // =====================================

    assignmentFile.addEventListener("change", function () {

        const file = this.files[0];

        if (!file) {

            fileNames.textContent = "No file selected";

            return;
        }

        const extension =
            file.name.split(".").pop().toLowerCase();

        if (!["pdf", "zip"].includes(extension)) {

            Swal.fire({
                icon: "error",
                title: "Invalid File",
                text: "Only PDF and ZIP files are accepted."
            });

            this.value = "";

            fileNames.textContent = "No file selected";

            return;
        }

        if (file.size > 10 * 1024 * 1024) {

            Swal.fire({
                icon: "error",
                title: "File Too Large",
                text: "Maximum file size is 10MB."
            });

            this.value = "";

            fileNames.textContent = "No file selected";

            return;
        }

        fileNames.textContent =
            `${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`;

    });

    // =====================================
    // SUBMIT ASSIGNMENT TO BACKEND
    // =====================================

    submissionForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const assignmentId =
            document.getElementById("assignmentId").value;

        const file = assignmentFile.files[0];

        if (!assignmentId || !file) {

            Swal.fire({
                icon: "warning",
                title: "Select File",
                text: "Please select a PDF or ZIP file."
            });

            return;
        }

        const extension =
            file.name.split(".").pop().toLowerCase();

        if (!["pdf", "zip"].includes(extension)) {

            Swal.fire({
                icon: "error",
                title: "Invalid File",
                text: "Only PDF and ZIP files are accepted."
            });

            return;
        }

        if (file.size > 10 * 1024 * 1024) {

            Swal.fire({
                icon: "error",
                title: "File Too Large",
                text: "Maximum file size is 10MB."
            });

            return;
        }

        const formData = new FormData();

        // Must match assignmentUpload.single("assignmentFile")
        formData.append("assignmentFile", file);

        submitBtn.disabled = true;

        submitBtn.innerHTML = `
            <i class="fas fa-spinner fa-spin"></i>
            Uploading...
        `;

        try {

            const result = await apiRequest(
                `/${encodeURIComponent(assignmentId)}/submit`,
                {
                    method: "POST",
                    body: formData
                }
            );

            closeSubmissionModal();

            await loadPageData();

            Swal.fire({
                icon: "success",
                title: "Assignment Submitted!",
                text: result.message || "Your assignment was submitted successfully.",
                confirmButtonColor: "#1769AA"
            });

        } catch (error) {

            console.error("Assignment Submission Error:", error);

            Swal.fire({
                icon: "error",
                title: "Submission Failed",
                text: error.message
            });

        } finally {

            submitBtn.disabled = false;

            submitBtn.innerHTML =
                '<i class="fas fa-paper-plane"></i> Submit Assignment';

        }

    });

    // =====================================
    // DISPLAY SUBMISSION HISTORY
    // =====================================

    function displaySubmissionHistory() {

        submissionHistory.innerHTML = "";

        if (submissions.length === 0) {

            submissionHistory.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-row">
                        <i class="fas fa-folder-open"></i>
                        <br><br>
                        You have not submitted any assignments yet.
                    </td>
                </tr>
            `;

            return;
        }

        submissions.forEach(submission => {

            const assignment = submission.assignment || {};

            const title = assignment.title || "Assignment";

            const hasMarks =
                submission.marks !== null &&
                submission.marks !== undefined;

            const hasFeedback =
                submission.feedback &&
                submission.feedback.trim() !== "";

            let statusText = "Under Review";
            let statusClass = "review";

            if (hasMarks || hasFeedback) {

                statusText = "Reviewed";
                statusClass = "reviewed";

            }

            const marksText = hasMarks
                ? `${submission.marks} / 100`
                : "Pending";

            const row = document.createElement("tr");

            row.innerHTML = `

                <td>${escapeHTML(title)}</td>

                <td>${formatDate(submission.submittedAt)}</td>

                <td class="file-name">
                    <i class="fas fa-file"></i>
                    ${escapeHTML(submission.fileName || "Uploaded file")}
                </td>

                <td>
                    <strong>${marksText}</strong>
                </td>

                <td>
                    <span class="history-status ${statusClass}">
                        ${statusText}
                    </span>
                </td>

                <td>
                    ${hasMarks || hasFeedback
                    ? `
                            <button
                                class="feedback-link"
                                data-history-feedback="${escapeHTML(submission._id)}">

                                <i class="fas fa-eye"></i>
                                View Feedback

                            </button>
                        `
                    : "Not Available"
                }
                </td>

            `;

            submissionHistory.appendChild(row);

        });

        document.querySelectorAll("[data-history-feedback]").forEach(button => {

            button.addEventListener("click", function () {

                openFeedbackModal(this.dataset.historyFeedback);

            });

        });

    }

    // =====================================
    // OPEN FEEDBACK MODAL
    // =====================================

    function openFeedbackModal(submissionId) {

        const submission = submissions.find(item =>
            String(item._id) === String(submissionId)
        );

        if (!submission) return;

        const assignment = submission.assignment || {};

        document.getElementById("feedbackAssignmentTitle").textContent =
            assignment.title || "Assignment";

        document.getElementById("feedbackMarks").textContent =
            submission.marks !== null && submission.marks !== undefined
                ? `${submission.marks} / 100`
                : "Not Marked";

        document.getElementById("feedbackComment").textContent =
            submission.feedback || "No feedback has been provided yet.";

        feedbackModal.classList.add("show");

    }

    // =====================================
    // CLOSE FEEDBACK MODAL
    // =====================================

    function closeFeedbackModal() {

        feedbackModal.classList.remove("show");

    }

    document.getElementById("closeFeedbackModal")
        .addEventListener("click", closeFeedbackModal);

    // =====================================
    // CLOSE MODALS
    // =====================================

    [submissionModal, feedbackModal].forEach(modal => {

        modal.addEventListener("click", function (event) {

            if (event.target === modal) {
                modal.classList.remove("show");
            }

        });

    });

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {

            submissionModal.classList.remove("show");

            feedbackModal.classList.remove("show");

        }

    });

    // =====================================
    // MOBILE SIDEBAR
    // =====================================

    const sidebar = document.getElementById("sidebar");

    const menuToggle = document.getElementById("menuToggle");

    const sidebarOverlay = document.getElementById("sidebarOverlay");

    function closeSidebar() {

        sidebar.classList.remove("show");

        sidebarOverlay.classList.remove("show");

    }

    menuToggle.addEventListener("click", function () {

        sidebar.classList.toggle("show");

        sidebarOverlay.classList.toggle("show");

    });

    sidebarOverlay.addEventListener("click", closeSidebar);

    // =====================================
    // REFRESH BUTTON
    // =====================================

    document.getElementById("refreshBtn")
        .addEventListener("click", loadPageData);

    // =====================================
    // LOGOUT
    // =====================================

    document.getElementById("logoutBtn")
        .addEventListener("click", function (event) {

            event.preventDefault();

            Swal.fire({

                title: "Are you sure?",

                text: "Do you want to log out from Edu Cortex?",

                icon: "warning",

                showCancelButton: true,

                confirmButtonColor: "#D94335",

                cancelButtonColor: "#1769AA",

                confirmButtonText: "Yes, Logout",

                cancelButtonText: "Cancel"

            }).then(result => {

                if (result.isConfirmed) {

                    localStorage.removeItem("studentToken");
                    sessionStorage.removeItem("studentToken");

                    localStorage.removeItem("studentName");

                    window.location.href = "../login.html";

                }

            });

        });

    // =====================================
    // INITIAL LOAD
    // =====================================

    loadPageData();

});
