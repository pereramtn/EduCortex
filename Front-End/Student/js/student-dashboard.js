
// ================================================
// EDU CORTEX - STUDENT DASHBOARD
// Real student data from Node.js / Express API
// ================================================

const API_BASE_URL = "http://localhost:5000/api";

// ================================================
// 1. STUDENT AUTHENTICATION
// ================================================

const studentToken =
    localStorage.getItem("studentToken") ||
    sessionStorage.getItem("studentToken");

if (!studentToken) {
    window.location.href = "login.html";
}

// ================================================
// 2. COMMON API FUNCTION
// ================================================

async function fetchStudentAPI(endpoint) {

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${studentToken}`
        }
    });

    let data = {};

    try {
        data = await response.json();
    } catch (error) {
        throw new Error("Invalid server response.");
    }

    if (!response.ok || data.success === false) {
        throw new Error(
            data.message || `Request failed: ${response.status}`
        );
    }

    return data;
}

// ================================================
// 3. COMMON HELPER FUNCTIONS
// ================================================

function getArray(data, possibleKeys = []) {

    if (Array.isArray(data)) {
        return data;
    }

    for (const key of possibleKeys) {
        if (Array.isArray(data?.[key])) {
            return data[key];
        }
    }

    return [];
}

function parseDate(value) {

    if (!value) return null;

    const dateString = String(value);

    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {

        const [year, month, day] =
            dateString.split("-").map(Number);

        return new Date(year, month - 1, day);
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {

    const date = parseDate(value);

    if (!date) return "Date not available";

    return date.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function getToday() {

    const now = new Date();

    return new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );
}

function setText(elementId, value) {

    const element = document.getElementById(elementId);

    if (element) {
        element.textContent = value;
    }
}

function showDashboardError(message) {

    if (typeof Swal !== "undefined") {

        Swal.fire({
            title: "Unable to load dashboard",
            text: message,
            icon: "error",
            confirmButtonColor: "#F87800"
        });

    } else {

        alert(message);
    }
}

// ================================================
// 4. PAGE INITIALIZATION
// ================================================

document.addEventListener("DOMContentLoaded", async function () {

    if (!studentToken) {
        window.location.href = "login.html";
        return;
    }

    setupSidebar();

    setupLogout();

    await loadStudentDashboard();

});

// ================================================
// 5. LOAD ALL STUDENT INFORMATION
// ================================================

async function loadStudentDashboard() {

    try {

        const results = await Promise.allSettled([

            // 0 - Student profile
            fetchStudentAPI("/students/profile"),

            // 1 - Student classes
            fetchStudentAPI("/classes/student/my-classes"),

            // 2 - Assignments
            fetchStudentAPI("/assignments/student"),

            // 3 - Assignment submissions
            fetchStudentAPI("/assignments/student/submissions"),

            // 4 - Attendance
            fetchStudentAPI("/attendance/my-attendance"),

            // 5 - Admin notices
            fetchStudentAPI("/notices/student")

        ]);

        // ----------------------------------------
        // STUDENT PROFILE
        // ----------------------------------------

        if (results[0].status === "fulfilled") {

            displayStudentProfile(results[0].value);

        } else {

            console.error(
                "Student profile error:",
                results[0].reason
            );

            const cachedName =
                localStorage.getItem("studentName") || "Student";

            updateStudentName(cachedName);

            const profileError = results[0].reason;

            if (
                profileError.message?.includes("401") ||
                profileError.message?.includes("403")
            ) {
                handleInvalidStudentSession();
                return;
            }
        }

        // ----------------------------------------
        // STUDENT CLASSES
        // ----------------------------------------

        if (results[1].status === "fulfilled") {

            const classes = getArray(
                results[1].value,
                ["classes", "myClasses", "data"]
            );

            displayUpcomingClasses(classes);

        } else {

            console.error(
                "Class loading error:",
                results[1].reason
            );

            setText("upcomingClassCount", "—");

            showClassMessage(
                "Unable to load your classes."
            );
        }

        // ----------------------------------------
        // STUDENT ASSIGNMENTS
        // ----------------------------------------

        if (results[2].status === "fulfilled") {

            const assignments = getArray(
                results[2].value,
                ["assignments", "data"]
            );

            let submissions = [];

            if (results[3].status === "fulfilled") {

                submissions = getArray(
                    results[3].value,
                    [
                        "submissions",
                        "assignmentSubmissions",
                        "data"
                    ]
                );

            } else {

                console.error(
                    "Submission loading error:",
                    results[3].reason
                );
            }

            displayStudentAssignments(
                assignments,
                submissions
            );

        } else {

            console.error(
                "Assignment loading error:",
                results[2].reason
            );

            setText("assignmentCount", "—");

            showAssignmentMessage(
                "Unable to load your assignments."
            );
        }

        // ----------------------------------------
        // STUDENT ATTENDANCE
        // ----------------------------------------

        if (results[4].status === "fulfilled") {

            displayAttendance(results[4].value);

        } else {

            console.error(
                "Attendance loading error:",
                results[4].reason
            );

            setText("attendanceRate", "—");
        }

        // ----------------------------------------
        // ADMIN NOTICES
        // ----------------------------------------

        if (results[5].status === "fulfilled") {

            const notices = getArray(
                results[5].value,
                ["notices", "data"]
            );

            displayStudentNotices(notices);

        } else {

            console.error(
                "Notice loading error:",
                results[5].reason
            );

            showNoticeMessage(
                "Unable to load notices at the moment."
            );
        }

    } catch (error) {

        console.error(
            "Dashboard error:",
            error
        );

        showDashboardError(
            "Something went wrong while loading your dashboard."
        );
    }
}

// ================================================
// 6. DISPLAY STUDENT PROFILE
// ================================================

function displayStudentProfile(data) {

    const student =
        data.student ||
        data.studentDetails ||
        data.profile ||
        data.data ||
        data;

    const studentName =
        student.fullName ||
        student.name ||
        localStorage.getItem("studentName") ||
        "Student";

    const studentGrade = student.grade
        ? `Grade ${String(student.grade).replace(/^grade\s*/i, "")}`
        : "Not assigned";

    localStorage.setItem("studentName", studentName);

    updateStudentName(studentName);

    setText("studentGrade", studentGrade);
}

function updateStudentName(name) {

    const welcomeName = document.getElementById(
        "welcomeStudentName"
    );

    const topName = document.getElementById(
        "topStudentName"
    );

    if (welcomeName) {
        welcomeName.textContent = name;
    }

    if (topName) {
        topName.textContent = name;
    }
}

// ================================================
// 7. DISPLAY UPCOMING CLASSES
// ================================================

function displayUpcomingClasses(classes) {

    const today = getToday();

    const upcomingClasses = classes
        .filter(classItem => {

            const classDate = parseDate(
                classItem.classDate
            );

            return classDate && classDate >= today;

        })
        .sort((a, b) => {

            return (
                parseDate(a.classDate) -
                parseDate(b.classDate)
            );

        });

    setText(
        "upcomingClassCount",
        upcomingClasses.length
    );

    const container = document.getElementById(
        "upcomingClassContainer"
    );

    if (!container) return;

    if (upcomingClasses.length === 0) {

        showClassMessage(
            "You don't have any upcoming classes."
        );

        return;
    }

    const nextClass = upcomingClasses[0];

    const date = parseDate(nextClass.classDate);

    const dayName = date.toLocaleDateString("en-US", {
        weekday: "short"
    }).toUpperCase();

    const dayNumber = date.getDate();

    const monthName = date.toLocaleDateString("en-US", {
        month: "short"
    }).toUpperCase();

    const subject = escapeHTML(
        nextClass.subject || "Class"
    );

    const lecturer = escapeHTML(
        nextClass.lecturer || "Lecturer not specified"
    );

    const startTime = escapeHTML(
        nextClass.startTime || "Not specified"
    );

    const endTime = escapeHTML(
        nextClass.endTime || ""
    );

    const location = escapeHTML(
        nextClass.location || "Location not specified"
    );

    const grade = nextClass.grade
        ? `Grade ${escapeHTML(nextClass.grade)}`
        : "";

    container.innerHTML = `

        <div class="class-box">

            <div class="class-date">

                <span>${dayName}</span>

                <h2>${dayNumber}</h2>

                <small>${monthName}</small>

            </div>

            <div class="class-details">

                <h4>${subject}</h4>

                <p>
                    <i class="fas fa-user-tie"></i>
                    ${lecturer}
                </p>

                <p>
                    <i class="fas fa-clock"></i>
                    ${startTime}${endTime ? ` - ${endTime}` : ""}
                </p>

                <p>
                    <i class="fas fa-map-marker-alt"></i>
                    ${location}
                </p>

                ${grade
                    ? `<p><i class="fas fa-graduation-cap"></i> ${grade}</p>`
                    : ""
                }

            </div>

            <span class="class-status">Upcoming</span>

        </div>

    `;
}

function showClassMessage(message) {

    const container = document.getElementById(
        "upcomingClassContainer"
    );

    if (!container) return;

    container.innerHTML = `

        <div class="empty-message">

            <i class="fas fa-calendar-times"></i>

            <p>${escapeHTML(message)}</p>

        </div>

    `;
}

// ================================================
// 8. DISPLAY STUDENT ASSIGNMENTS
// ================================================

function displayStudentAssignments(assignments, submissions) {

    const submittedAssignmentIds = new Set();

    submissions.forEach(submission => {

        const assignmentReference =
            submission.assignmentId ||
            submission.assignment ||
            submission.assignment_id;

        const assignmentId =
            typeof assignmentReference === "object"
                ? assignmentReference?._id
                : assignmentReference;

        if (assignmentId) {
            submittedAssignmentIds.add(
                String(assignmentId)
            );
        }
    });

    const incompleteAssignments = assignments.filter(
        assignment => {

            const assignmentId = String(
                assignment._id ||
                assignment.id ||
                ""
            );

            const isSubmitted =
                submittedAssignmentIds.has(assignmentId);

            return !isSubmitted;
        }
    );

    setText(
        "assignmentCount",
        incompleteAssignments.length
    );

    const container = document.getElementById(
        "studentAssignmentsContainer"
    );

    if (!container) return;

    if (incompleteAssignments.length === 0) {

        container.innerHTML = `

            <div class="empty-message">

                <i class="fas fa-check-circle"></i>

                <p>
                    Great! You have no incomplete assignments.
                </p>

            </div>

        `;

        return;
    }

    container.innerHTML = incompleteAssignments
        .slice(0, 3)
        .map(assignment => {

            const title = escapeHTML(
                assignment.title || "Untitled Assignment"
            );

            const deadline =
                assignment.deadline ||
                assignment.dueDate ||
                assignment.submissionDate;

            const deadlineText = deadline
                ? `Due: ${formatDate(deadline)}`
                : "Deadline not specified";

            return `

                <div class="assignment-item">

                    <div class="assignment-icon">

                        <i class="fas fa-file-alt"></i>

                    </div>

                    <div class="assignment-details">

                        <h4>${title}</h4>

                        <p>${escapeHTML(deadlineText)}</p>

                    </div>

                    <span class="pending-status">
                        Pending
                    </span>

                </div>

            `;

        })
        .join("");
}

function showAssignmentMessage(message) {

    const container = document.getElementById(
        "studentAssignmentsContainer"
    );

    if (!container) return;

    container.innerHTML = `

        <div class="empty-message">

            <i class="fas fa-exclamation-circle"></i>

            <p>${escapeHTML(message)}</p>

        </div>

    `;
}

// ================================================
// 9. DISPLAY ATTENDANCE RATE
// ================================================

function displayAttendance(data) {

    const attendanceRecords = getArray(
        data,
        [
            "attendance",
            "attendances",
            "records",
            "myAttendance",
            "data"
        ]
    );

    let individualRecords = [];

    attendanceRecords.forEach(item => {

        if (Array.isArray(item.records)) {

            individualRecords.push(...item.records);

        } else {

            individualRecords.push(item);

        }
    });

    if (individualRecords.length === 0) {

        setText("attendanceRate", "0%");

        return;
    }

    let presentCount = 0;
    let countedRecords = 0;

    individualRecords.forEach(record => {

        const status = String(
            record.status ||
            record.attendanceStatus ||
            ""
        ).toLowerCase();

        if (["present", "absent"].includes(status)) {

            countedRecords++;

            if (status === "present") {
                presentCount++;
            }
        }
    });

    if (countedRecords === 0) {

        setText("attendanceRate", "—");

        return;
    }

    const percentage = Math.round(
        (presentCount / countedRecords) * 100
    );

    setText(
        "attendanceRate",
        `${percentage}%`
    );
}

// ================================================
// 10. DISPLAY ADMIN NOTICES
// ================================================

function displayStudentNotices(notices) {

    const container = document.getElementById(
        "studentNoticesContainer"
    );

    const noticeCount = document.getElementById(
        "noticeCount"
    );

    if (!container) {

        console.error(
            "studentNoticesContainer not found in HTML."
        );

        return;
    }

    // Only display active notices
    const activeNotices = notices
        .filter(notice => notice.isActive !== false)
        .sort((a, b) => {

            return (
                new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0)
            );

        });

    // Update notice badge
    if (noticeCount) {

        noticeCount.textContent =
            activeNotices.length > 0
                ? `${activeNotices.length} NEW`
                : "NO NEW";

        noticeCount.style.display = "inline-block";
    }

    // No notices
    if (activeNotices.length === 0) {

        container.innerHTML = `

            <div class="notice-empty">

                <i class="fas fa-bell-slash"></i>

                <h4>No New Notices</h4>

                <p>
                    There are currently no announcements.
                    Please check again later.
                </p>

            </div>

        `;

        return;
    }

    // Display admin notices
    container.innerHTML = activeNotices
        .map((notice, index) => {

            const title = escapeHTML(
                notice.title || "Untitled Notice"
            );

            const description = escapeHTML(
                notice.description || "No description available."
            );

            const category = escapeHTML(
                notice.category || "General"
            );

            const postedDate = notice.createdAt
                ? formatDate(notice.createdAt)
                : "Date unavailable";

            const isLatest = index === 0;

            return `

                <div class="notice-content
                    ${isLatest ? "latest-notice" : ""}">

                    <div class="notice-top-row">

                        <span class="notice-category">

                            <i class="fas fa-tag"></i>

                            ${category}

                        </span>

                        ${isLatest
                            ? `
                                <span class="latest-badge">

                                    <i class="fas fa-star"></i>
                                    LATEST

                                </span>
                            `
                            : ""
                        }

                    </div>

                    <h4>${title}</h4>

                    <p>${description}</p>

                    <div class="notice-date">

                        <i class="fas fa-clock"></i>

                        Posted: ${escapeHTML(postedDate)}

                    </div>

                </div>

            `;

        })
        .join("");
}

// ================================================
// 11. NOTICE ERROR MESSAGE
// ================================================

function showNoticeMessage(message) {

    const container = document.getElementById(
        "studentNoticesContainer"
    );

    if (!container) return;

    container.innerHTML = `

        <div class="notice-empty">

            <i class="fas fa-exclamation-circle"></i>

            <p>${escapeHTML(message)}</p>

        </div>

    `;
}

// ================================================
// 12. INVALID SESSION HANDLING
// ================================================

function handleInvalidStudentSession() {

    localStorage.removeItem("studentToken");

    sessionStorage.removeItem("studentToken");

    localStorage.removeItem("studentName");

    window.location.href = "login.html";
}

// ================================================
// 13. MOBILE SIDEBAR
// ================================================

function setupSidebar() {

    const menuToggle = document.getElementById(
        "menuToggle"
    );

    const sidebar = document.getElementById(
        "sidebar"
    );

    if (!menuToggle || !sidebar) return;

    menuToggle.addEventListener("click", function () {

        sidebar.classList.toggle("show");

    });

    document.addEventListener("click", function (event) {

        if (
            window.innerWidth <= 768 &&
            !sidebar.contains(event.target) &&
            !menuToggle.contains(event.target)
        ) {

            sidebar.classList.remove("show");

        }

    });
}

// ================================================
// 14. STUDENT LOGOUT
// ================================================

function setupLogout() {

    const logoutBtn = document.getElementById(
        "logoutBtn"
    );

    if (!logoutBtn) return;

    logoutBtn.addEventListener("click", function (event) {

        event.preventDefault();

        const logoutStudent = function () {

            localStorage.removeItem("studentToken");

            sessionStorage.removeItem("studentToken");

            localStorage.removeItem("studentName");

            window.location.href = "../login.html";

        };

        if (typeof Swal !== "undefined") {

            Swal.fire({

                title: "Are you sure?",

                text: "Do you want to logout from Edu Cortex?",

                icon: "warning",

                showCancelButton: true,

                confirmButtonColor: "#F87800",

                cancelButtonColor: "#001663",

                confirmButtonText: "Yes, Logout",

                cancelButtonText: "Cancel"

            }).then(result => {

                if (result.isConfirmed) {

                    Swal.fire({

                        title: "Logged Out!",

                        text: "You have successfully logged out.",

                        icon: "success",

                        confirmButtonColor: "#1769AA"

                    }).then(() => {

                        logoutStudent();

                    });

                }

            });

        } else {

            if (confirm(
                "Do you want to logout from Edu Cortex?"
            )) {

                logoutStudent();

            }
        }
    });
}
