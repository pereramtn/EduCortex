
 // ==========================================
 // EDU CORTEX - ADMIN ASSIGNMENT MANAGEMENT
 // ==========================================


// ==========================================
// 1. API CONFIGURATION
// ==========================================

const ASSIGNMENT_API_URL = "http://localhost:5000/api/assignments";


// ==========================================
// 2. GLOBAL VARIABLES
// ==========================================

let assignments = [];
let submissions = [];


// ==========================================
// 3. GET HTML ELEMENTS
// ==========================================

// Assignment form
const assignmentForm = document.getElementById("assignmentForm");
const assignmentTitle = document.getElementById("assignmentTitle");
const assignmentGrade = document.getElementById("assignmentGrade");
const assignmentDate = document.getElementById("assignmentDate");
const submissionDeadline = document.getElementById("submissionDeadline");
const assignmentDescription = document.getElementById("assignmentDescription");
const createAssignmentBtn = document.getElementById("createAssignmentBtn");

// Assignment list
const assignmentsTableBody = document.getElementById("assignmentsTableBody");
const assignmentGradeFilter = document.getElementById("assignmentGradeFilter");
const assignmentSearch = document.getElementById("assignmentSearch");
const filterAssignmentsBtn = document.getElementById("filterAssignmentsBtn");

// Submission filters
const submissionGradeFilter = document.getElementById("submissionGradeFilter");
const submissionAssignmentFilter = document.getElementById("submissionAssignmentFilter");
const loadSubmissionsBtn = document.getElementById("loadSubmissionsBtn");
const submissionsTableBody = document.getElementById("submissionsTableBody");

// Statistics
const totalAssignmentsElement = document.getElementById("totalAssignments");
const totalSubmissionsElement = document.getElementById("totalSubmissions");
const markedSubmissionsElement = document.getElementById("markedSubmissions");
const pendingSubmissionsElement = document.getElementById("pendingSubmissions");

// Edit assignment modal
const editAssignmentModal = document.getElementById("editAssignmentModal");
const editAssignmentForm = document.getElementById("editAssignmentForm");
const editAssignmentId = document.getElementById("editAssignmentId");
const editAssignmentTitle = document.getElementById("editAssignmentTitle");
const editAssignmentDescription = document.getElementById("editAssignmentDescription");
const editAssignmentDate = document.getElementById("editAssignmentDate");
const editSubmissionDeadline = document.getElementById("editSubmissionDeadline");

// Marks modal
const marksModal = document.getElementById("marksModal");
const marksForm = document.getElementById("marksForm");
const marksSubmissionId = document.getElementById("marksSubmissionId");
const marksStudentName = document.getElementById("marksStudentName");
const assignmentMarks = document.getElementById("assignmentMarks");
const adminFeedback = document.getElementById("adminFeedback");
const saveMarksBtn = document.getElementById("saveMarksBtn");

// Sidebar
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");

// Logout
const logoutBtn = document.getElementById("logoutBtn");


// ==========================================
// 4. ADMIN TOKEN
// ==========================================

function getAdminToken() {

    return (
        localStorage.getItem("adminToken") ||
        sessionStorage.getItem("adminToken")
    );

}


// ==========================================
// 5. API REQUEST HELPER
// ==========================================

async function assignmentApiRequest(endpoint, options = {}) {

    const token = getAdminToken();

    if (!token) {
        throw new Error("Admin login token not found. Please login again.");
    }

    const headers = {
        "Authorization": `Bearer ${token}`,
        "Accept": "application/json",
        ...options.headers
    };

    // Add JSON content type unless sending FormData
    if (!(options.body instanceof FormData) && options.body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${ASSIGNMENT_API_URL}${endpoint}`, {
        ...options,
        headers
    });

    if (response.status === 401 || response.status === 403) {
        throw new Error("Your admin session is invalid or expired. Please login again.");
    }

    const contentType = response.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
        throw new Error("Backend returned an invalid response. Please check the server and API route.");
    }

    const result = await response.json();

    if (!response.ok || result.success === false) {
        throw new Error(result.message || "Something went wrong.");
    }

    return result;

}


// ==========================================
// 6. SAFE HTML TEXT
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];

    });

}


// ==========================================
// 7. DATE FORMAT
// ==========================================

function formatDate(dateValue) {

    if (!dateValue) return "-";

    const date = new Date(String(dateValue).slice(0, 10) + "T00:00:00");

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

}


// ==========================================
// 8. DISPLAY ADMIN NAME
// ==========================================

const adminNameElement = document.getElementById("adminName");

if (adminNameElement) {

    adminNameElement.textContent =
        localStorage.getItem("adminName") ||
        localStorage.getItem("adminEmail") ||
        sessionStorage.getItem("adminName") ||
        "Administrator";

}


// ==========================================
// 9. CREATE ASSIGNMENT
// ==========================================

if (assignmentForm) {

    assignmentForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const title = assignmentTitle.value.trim();
        const grade = assignmentGrade.value;
        const date = assignmentDate.value;
        const deadline = submissionDeadline.value;
        const description = assignmentDescription.value.trim();

        if (!title || !grade || !date || !deadline || !description) {

            Swal.fire({
                icon: "warning",
                title: "Missing Information",
                text: "Please complete all required assignment fields."
            });

            return;

        }

        if (deadline < date) {

            Swal.fire({
                icon: "warning",
                title: "Invalid Deadline",
                text: "Submission deadline cannot be earlier than the assignment date."
            });

            return;

        }

        const assignmentData = {
            title,
            description,
            grade,
            assignmentDate: date,
            submissionDeadline: deadline
        };

        try {

            createAssignmentBtn.disabled = true;

            createAssignmentBtn.innerHTML =
                '<i class="fas fa-spinner fa-spin"></i> Creating...';

            const result = await assignmentApiRequest("/create", {
                method: "POST",
                body: JSON.stringify(assignmentData)
            });

            await Swal.fire({
                icon: "success",
                title: "Assignment Created!",
                text: result.message || "Assignment successfully created.",
                confirmButtonColor: "#1769AA"
            });

            assignmentForm.reset();

            await loadAssignments();

        } catch (error) {

            console.error("Create Assignment Error:", error);

            Swal.fire({
                icon: "error",
                title: "Creation Failed",
                text: error.message
            });

        } finally {

            createAssignmentBtn.disabled = false;

            createAssignmentBtn.innerHTML =
                '<i class="fas fa-plus"></i> Create Assignment';

        }

    });

}


// ==========================================
// 10. LOAD ALL ASSIGNMENTS
// ==========================================

async function loadAssignments() {

    try {

        assignmentsTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-table">
                    <i class="fas fa-spinner fa-spin"></i>
                    <p>Loading assignments...</p>
                </td>
            </tr>
        `;

        const result = await assignmentApiRequest("/all", {
            method: "GET"
        });

        assignments = Array.isArray(result.assignments)
            ? result.assignments
            : [];

        displayAssignments(assignments);

        updateAssignmentDropdown();

        await loadStatistics();

    } catch (error) {

        console.error("Load Assignments Error:", error);

        assignmentsTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-table">
                    <i class="fas fa-exclamation-circle"></i>
                    <p>${escapeHTML(error.message)}</p>
                </td>
            </tr>
        `;

    }

}


// ==========================================
// 11. DISPLAY ASSIGNMENTS
// ==========================================

function displayAssignments(data) {

    if (!assignmentsTableBody) return;

    if (!data.length) {

        assignmentsTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-table">
                    <i class="fas fa-folder-open"></i>
                    <p>No assignments found.</p>
                </td>
            </tr>
        `;

        return;

    }

    assignmentsTableBody.innerHTML = data.map((assignment, index) => {

        const id = escapeHTML(assignment._id);

        const title = escapeHTML(assignment.title);

        const grade = escapeHTML(assignment.grade);

        const assignmentDay = formatDate(assignment.assignmentDate);

        const deadline = formatDate(assignment.submissionDeadline);

        const count = Number(assignment.submissionCount ?? assignment.totalSubmissions ?? 0);

        return `
            <tr>
                <td>${index + 1}</td>

                <td>
                    <strong>${title}</strong>
                </td>

                <td>
                    <span class="grade-badge">${grade}</span>
                </td>

                <td>${assignmentDay}</td>

                <td>${deadline}</td>

                <td>
                    <strong>${count}</strong>
                </td>

                <td>
                    <div class="assignment-action-buttons">

                        <button
                            type="button"
                            class="edit-action-btn"
                            data-action="edit-assignment"
                            data-id="${id}"
                            title="Edit Assignment">
                            <i class="fas fa-edit"></i>
                        </button>

                        <button
                            type="button"
                            class="delete-action-btn"
                            data-action="delete-assignment"
                            data-id="${id}"
                            title="Delete Assignment">
                            <i class="fas fa-trash"></i>
                        </button>

                    </div>
                </td>
            </tr>
        `;

    }).join("");

}


// ==========================================
// 12. FILTER ASSIGNMENTS
// ==========================================

function filterAssignments() {

    const selectedGrade = assignmentGradeFilter.value;

    const searchText = assignmentSearch.value.trim().toLowerCase();

    const filtered = assignments.filter(assignment => {

        const gradeMatch =
            selectedGrade === "all" ||
            assignment.grade === selectedGrade;

        const titleMatch =
            String(assignment.title || "").toLowerCase().includes(searchText);

        return gradeMatch && titleMatch;

    });

    displayAssignments(filtered);

}


if (filterAssignmentsBtn) {

    filterAssignmentsBtn.addEventListener("click", filterAssignments);

}

if (assignmentGradeFilter) {

    assignmentGradeFilter.addEventListener("change", filterAssignments);

}

if (assignmentSearch) {

    assignmentSearch.addEventListener("input", filterAssignments);

}


// ==========================================
// 13. EDIT ASSIGNMENT
// ==========================================

function openEditAssignmentModal(id) {

    const assignment = assignments.find(item =>
        String(item._id) === String(id)
    );

    if (!assignment) return;

    editAssignmentId.value = assignment._id;

    editAssignmentTitle.value = assignment.title || "";

    editAssignmentDescription.value = assignment.description || "";

    editAssignmentDate.value =
        String(assignment.assignmentDate || "").slice(0, 10);

    editSubmissionDeadline.value =
        String(assignment.submissionDeadline || "").slice(0, 10);

    editAssignmentModal.classList.add("show");

}


if (editAssignmentForm) {

    editAssignmentForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const id = editAssignmentId.value;

        const title = editAssignmentTitle.value.trim();

        const description = editAssignmentDescription.value.trim();

        const date = editAssignmentDate.value;

        const deadline = editSubmissionDeadline.value;

        if (!title || !description || !date || !deadline) {

            Swal.fire({
                icon: "warning",
                title: "Missing Information",
                text: "Please complete all fields."
            });

            return;

        }

        if (deadline < date) {

            Swal.fire({
                icon: "warning",
                title: "Invalid Deadline",
                text: "Submission deadline cannot be earlier than the assignment date."
            });

            return;

        }

        try {

            const result = await assignmentApiRequest(`/${encodeURIComponent(id)}`, {

                method: "PUT",

                body: JSON.stringify({
                    title,
                    description,
                    assignmentDate: date,
                    submissionDeadline: deadline
                })

            });

            closeEditAssignmentModal();

            await Swal.fire({
                icon: "success",
                title: "Assignment Updated",
                text: result.message || "Assignment updated successfully."
            });

            await loadAssignments();

        } catch (error) {

            console.error("Update Assignment Error:", error);

            Swal.fire({
                icon: "error",
                title: "Update Failed",
                text: error.message
            });

        }

    });

}


// ==========================================
// 14. CLOSE EDIT MODAL
// ==========================================

function closeEditAssignmentModal() {

    if (editAssignmentModal) {
        editAssignmentModal.classList.remove("show");
    }

}

const closeEditAssignmentBtn =
    document.getElementById("closeEditAssignmentModal");

if (closeEditAssignmentBtn) {

    closeEditAssignmentBtn.addEventListener(
        "click",
        closeEditAssignmentModal
    );

}


// ==========================================
// 15. DELETE ASSIGNMENT
// ==========================================

async function deleteAssignment(id) {

    const confirmation = await Swal.fire({

        title: "Delete Assignment?",

        text: "Are you sure you want to delete this assignment?",

        icon: "warning",

        showCancelButton: true,

        confirmButtonColor: "#d33",

        cancelButtonColor: "#1769AA",

        confirmButtonText: "Yes, Delete"

    });

    if (!confirmation.isConfirmed) return;

    try {

        const result = await assignmentApiRequest(`/${encodeURIComponent(id)}`, {

            method: "DELETE"

        });

        await Swal.fire({
            icon: "success",
            title: "Deleted!",
            text: result.message || "Assignment deleted successfully."
        });

        await loadAssignments();

    } catch (error) {

        console.error("Delete Assignment Error:", error);

        Swal.fire({
            icon: "error",
            title: "Delete Failed",
            text: error.message
        });

    }

}


// ==========================================
// 16. ASSIGNMENT TABLE ACTIONS
// ==========================================

if (assignmentsTableBody) {

    assignmentsTableBody.addEventListener("click", function (event) {

        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const id = button.dataset.id;

        if (button.dataset.action === "edit-assignment") {

            openEditAssignmentModal(id);

        }

        if (button.dataset.action === "delete-assignment") {

            deleteAssignment(id);

        }

    });

}


// ==========================================
// 17. UPDATE ASSIGNMENT DROPDOWN
// ==========================================

function updateAssignmentDropdown() {

    const selectedGrade = submissionGradeFilter.value;

    submissionAssignmentFilter.innerHTML =
        '<option value="">Choose Assignment</option>';

    if (!selectedGrade) {

        submissionAssignmentFilter.disabled = true;

        return;

    }

    const gradeAssignments = assignments.filter(assignment =>
        assignment.grade === selectedGrade
    );

    if (!gradeAssignments.length) {

        submissionAssignmentFilter.innerHTML =
            '<option value="">No Assignments Found</option>';

        submissionAssignmentFilter.disabled = true;

        return;

    }

    gradeAssignments.forEach(assignment => {

        const option = document.createElement("option");

        option.value = assignment._id;

        option.textContent = assignment.title;

        submissionAssignmentFilter.appendChild(option);

    });

    submissionAssignmentFilter.disabled = false;

}


if (submissionGradeFilter) {

    submissionGradeFilter.addEventListener("change", function () {

        updateAssignmentDropdown();

        submissions = [];

        submissionsTableBody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-table">
                    <i class="fas fa-file-alt"></i>
                    <p>Select an assignment to view submissions.</p>
                </td>
            </tr>
        `;

    });

}


// ==========================================
// 18. LOAD STUDENT SUBMISSIONS
// ==========================================

async function loadSubmissions() {

    const grade = submissionGradeFilter.value;

    const assignmentId = submissionAssignmentFilter.value;

    if (!grade || !assignmentId) {

        Swal.fire({
            icon: "warning",
            title: "Select Assignment",
            text: "Please select a grade and assignment."
        });

        return;

    }

    try {

        submissionsTableBody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-table">
                    <i class="fas fa-spinner fa-spin"></i>
                    <p>Loading submissions...</p>
                </td>
            </tr>
        `;

        const result = await assignmentApiRequest(
            `/${encodeURIComponent(assignmentId)}/submissions`,
            {
                method: "GET"
            }
        );

        submissions = Array.isArray(result.submissions)
            ? result.submissions
            : [];

        displaySubmissions(submissions);

        updateStatisticsFromSubmissions();

    } catch (error) {

        console.error("Load Submissions Error:", error);

        submissionsTableBody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-table">
                    <i class="fas fa-exclamation-circle"></i>
                    <p>${escapeHTML(error.message)}</p>
                </td>
            </tr>
        `;

    }

}


if (loadSubmissionsBtn) {

    loadSubmissionsBtn.addEventListener("click", loadSubmissions);

}


// ==========================================
// 19. DISPLAY STUDENT SUBMISSIONS
// ==========================================

function displaySubmissions(data) {

    if (!data.length) {

        submissionsTableBody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-table">
                    <i class="fas fa-file-alt"></i>
                    <p>No students have submitted this assignment yet.</p>
                </td>
            </tr>
        `;

        return;

    }

    submissionsTableBody.innerHTML = data.map((submission, index) => {

        const student = submission.student || {};

        const studentName = escapeHTML(
            submission.studentName ||
            student.fullName ||
            "Unknown Student"
        );

        const email = escapeHTML(
            submission.studentEmail ||
            student.email ||
            "-"
        );

        const submittedDate = formatDate(submission.submittedAt);

        const marksGiven =
            submission.marks !== null &&
            submission.marks !== undefined;

        const marks = marksGiven
            ? `${escapeHTML(submission.marks)} / 100`
            : "Not Marked";

        const status = marksGiven ? "Marked" : "Pending";

        const statusClass = marksGiven ? "marked-status" : "pending-status";

        const id = escapeHTML(submission._id);

        const fileName = escapeHTML(
            submission.fileName ||
            submission.originalName ||
            "Submitted File"
        );

        return `
            <tr>

                <td>${index + 1}</td>

                <td><strong>${studentName}</strong></td>

                <td>${email}</td>

                <td>${submittedDate}</td>

                <td>
                    <button
                        type="button"
                        class="download-file-btn"
                        data-action="download-file"
                        data-id="${id}">
                        <i class="fas fa-download"></i>
                        ${fileName}
                    </button>
                </td>

                <td><strong>${marks}</strong></td>

                <td>
                    <span class="submission-status ${statusClass}">
                        ${status}
                    </span>
                </td>

                <td>
                    <button
                        type="button"
                        class="edit-action-btn"
                        data-action="give-marks"
                        data-id="${id}"
                        title="${marksGiven ? "Edit Marks" : "Give Marks"}">

                        <i class="fas fa-pen"></i>

                    </button>
                </td>

            </tr>
        `;

    }).join("");

}


// ==========================================
// 20. OPEN MARKS MODAL
// ==========================================

function openMarksModal(id) {

    const submission = submissions.find(item =>
        String(item._id) === String(id)
    );

    if (!submission) return;

    const student = submission.student || {};

    marksSubmissionId.value = submission._id;

    marksStudentName.textContent =
        submission.studentName ||
        student.fullName ||
        "Student";

    assignmentMarks.value =
        submission.marks ?? "";

    adminFeedback.value =
        submission.feedback || "";

    marksModal.classList.add("show");

}


// ==========================================
// 21. SAVE / EDIT STUDENT MARKS
// ==========================================

if (marksForm) {

    marksForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const id = marksSubmissionId.value;

        const marks = Number(assignmentMarks.value);

        const feedback = adminFeedback.value.trim();

        if (
            assignmentMarks.value === "" ||
            !Number.isInteger(marks) ||
            marks < 0 ||
            marks > 100
        ) {

            Swal.fire({
                icon: "warning",
                title: "Invalid Marks",
                text: "Please enter a whole number between 0 and 100."
            });

            return;

        }

        try {

            saveMarksBtn.disabled = true;

            saveMarksBtn.innerHTML =
                '<i class="fas fa-spinner fa-spin"></i> Saving...';

            const result = await assignmentApiRequest(
                `/submissions/${encodeURIComponent(id)}/marks`,
                {
                    method: "PUT",
                    body: JSON.stringify({
                        marks,
                        feedback
                    })
                }
            );

            closeMarksModal();

            await Swal.fire({
                icon: "success",
                title: "Marks Saved!",
                text: result.message || "Student marks successfully saved."
            });

            // Reload current assignment submissions
            await loadSubmissions();

            // Reload statistics
            await loadStatistics();

        } catch (error) {

            console.error("Save Marks Error:", error);

            Swal.fire({
                icon: "error",
                title: "Marks Update Failed",
                text: error.message
            });

        } finally {

            saveMarksBtn.disabled = false;

            saveMarksBtn.innerHTML =
                '<i class="fas fa-save"></i> Save Marks';

        }

    });

}


// ==========================================
// 22. CLOSE MARKS MODAL
// ==========================================

function closeMarksModal() {

    if (marksModal) {
        marksModal.classList.remove("show");
    }

}

const closeMarksBtn = document.getElementById("closeMarksModal");

if (closeMarksBtn) {

    closeMarksBtn.addEventListener("click", closeMarksModal);

}


// ==========================================
// 23. DOWNLOAD SUBMITTED FILE
// ==========================================

async function downloadSubmissionFile(id) {

    try {

        const token = getAdminToken();

        if (!token) {
            throw new Error("Admin login token not found.");
        }

        const response = await fetch(
            `${ASSIGNMENT_API_URL}/submissions/${encodeURIComponent(id)}/download`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        if (!response.ok) {

            let message = "Unable to download the submitted file.";

            try {
                const result = await response.json();
                message = result.message || message;
            } catch (error) {
                // Keep default error message
            }

            throw new Error(message);

        }

        const blob = await response.blob();

        const objectURL = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = objectURL;

        link.download = "student-assignment";

        document.body.appendChild(link);

        link.click();

        link.remove();

        URL.revokeObjectURL(objectURL);

    } catch (error) {

        console.error("Download File Error:", error);

        Swal.fire({
            icon: "error",
            title: "Download Failed",
            text: error.message
        });

    }

}


// ==========================================
// 24. SUBMISSION TABLE ACTIONS
// ==========================================

if (submissionsTableBody) {

    submissionsTableBody.addEventListener("click", function (event) {

        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const id = button.dataset.id;

        if (button.dataset.action === "give-marks") {

            openMarksModal(id);

        }

        if (button.dataset.action === "download-file") {

            downloadSubmissionFile(id);

        }

    });

}


// ==========================================
// 25. LOAD STATISTICS
// ==========================================

async function loadStatistics() {

    try {

        // Fetch assignments if they have not already been loaded
        if (!assignments.length) {
            const result = await assignmentApiRequest("/all", {
                method: "GET"
            });

            assignments = Array.isArray(result.assignments)
                ? result.assignments
                : [];
        }

        totalAssignmentsElement.textContent = assignments.length;

        const total = assignments.reduce((sum, item) => {

            return sum + Number(
                item.submissionCount ?? item.totalSubmissions ?? 0
            );

        }, 0);

        totalSubmissionsElement.textContent = total;

        // This endpoint returns overall submission statistics.
        const result = await assignmentApiRequest("/statistics", {
            method: "GET"
        });

        const stats = result.statistics || {};

        markedSubmissionsElement.textContent =
            Number(stats.markedSubmissions || 0);

        pendingSubmissionsElement.textContent =
            Number(stats.pendingSubmissions || 0);

    } catch (error) {

        console.error("Statistics Error:", error);

    }

}


// ==========================================
// 26. UPDATE STATISTICS AFTER LOADING
// ==========================================

function updateStatisticsFromSubmissions() {

    const marked = submissions.filter(submission =>
        submission.marks !== null &&
        submission.marks !== undefined
    ).length;

    const pending = submissions.length - marked;

    // These are the counts for the currently selected assignment.
    // Overall counts are refreshed from the statistics API.
    console.log("Current assignment submissions:", {
        total: submissions.length,
        marked,
        pending
    });

}


// ==========================================
// 27. SIDEBAR
// ==========================================

function openSidebar() {

    if (sidebar) sidebar.classList.add("show");

    if (sidebarOverlay) sidebarOverlay.classList.add("show");

}

function closeSidebar() {

    if (sidebar) sidebar.classList.remove("show");

    if (sidebarOverlay) sidebarOverlay.classList.remove("show");

}

if (menuToggle) {

    menuToggle.addEventListener("click", openSidebar);

}

if (sidebarOverlay) {

    sidebarOverlay.addEventListener("click", closeSidebar);

}


// ==========================================
// 28. CLOSE MODALS WITH ESCAPE KEY
// ==========================================

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {

        closeEditAssignmentModal();

        closeMarksModal();

        closeSidebar();

    }

});


// ==========================================
// ADMIN LOGOUT
// ==========================================

function handleLogout() {

    Swal.fire({

        title: "Logout?",
        text: "Are you sure you want to logout?",
        icon: "question",

        showCancelButton: true,

        confirmButtonColor: "#F87800",
        cancelButtonColor: "#6C757D",

        confirmButtonText: "Yes, Logout",
        cancelButtonText: "Cancel"

    }).then((result) => {

        if (result.isConfirmed) {

            // Remove admin authentication
            localStorage.removeItem("adminToken");
            sessionStorage.removeItem("adminToken");

            // Redirect to admin login
            window.location.replace("../login.html");

        }

    });

}


// Logout button event
// ==========================================
// ==========================================

const logoutButton = document.getElementById("logoutBtn");

if (logoutButton) {
    logoutButton.addEventListener("click", handleLogout);
}


// ==========================================
// 30. INITIALIZE ASSIGNMENT PAGE
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    // Check admin authentication
    if (!getAdminToken()) {

        Swal.fire({
            icon: "warning",
            title: "Login Required",
            text: "Please login as an administrator."
        }).then(() => {

            window.location.href = "../admin-login.html";

        });

        return;

    }

    // Set minimum dates
    const today = new Date().toISOString().split("T")[0];

    if (assignmentDate) {
        assignmentDate.min = today;
    }

    if (submissionDeadline) {
        submissionDeadline.min = today;
    }

    // Load assignment data
    loadAssignments();

});
