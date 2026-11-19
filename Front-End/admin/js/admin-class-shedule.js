
// =====================================
// ADMIN CLASS SCHEDULE MANAGEMENT
// CONNECTED TO MONGODB API
// =====================================

const API_URL = "http://localhost:5000/api/classes";

let classSchedule = [];

// =====================================
// ELEMENTS
// =====================================

const classForm = document.getElementById("classForm");
const classFormModal = document.getElementById("classFormModal");
const detailsModal = document.getElementById("detailsModal");

const calendarDays = document.getElementById("calendarDays");
const monthYear = document.getElementById("monthYear");

const gradeFilter = document.getElementById("gradeFilter");
const statusFilter = document.getElementById("statusFilter");

const classTableBody = document.getElementById("classTableBody");

// =====================================
// ADMIN NAME
// =====================================

let adminData = {};

try {
    adminData = JSON.parse(
        localStorage.getItem("adminData") ||
        sessionStorage.getItem("adminData") ||
        "{}"
    );
} catch (error) {
    adminData = {};
}

document.getElementById("adminName").textContent =
    adminData.name || "Administrator";

// =====================================
// GET ADMIN TOKEN
// =====================================

function getAdminToken() {
    return (
        localStorage.getItem("adminToken") ||
        sessionStorage.getItem("adminToken")
    );
}

// =====================================
// API REQUEST HELPER
// =====================================

async function apiRequest(url, method = "GET", body = null) {

    const token = getAdminToken();

    if (!token) {
        Swal.fire({
            icon: "warning",
            title: "Login Required",
            text: "Please login as an administrator again."
        }).then(() => {
            window.location.href = "../login.html";
        });

        throw new Error("Admin token not found.");
    }

    const options = {
        method: method,
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        }
    };

    if (body) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    let data = {};

    try {
        data = await response.json();
    } catch (error) {
        data = {};
    }

    if (!response.ok) {

        if (response.status === 401 || response.status === 403) {
            throw new Error(
                data.message || "Your admin session is invalid. Please login again."
            );
        }

        throw new Error(
            data.message || "Something went wrong. Please try again."
        );
    }

    return data;
}

// =====================================
// DATE HELPERS
// =====================================

function formatDate(year, month, day) {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getTodayDate() {
    const today = new Date();

    return formatDate(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );
}

// Convert MongoDB ISO date into YYYY-MM-DD
function normalizeClassDate(date) {
    return String(date).slice(0, 10);
}

function getClassStatus(classDate) {
    return classDate < getTodayDate()
        ? "completed"
        : "upcoming";
}

function formatDisplayDate(dateString) {
    return new Date(dateString + "T00:00:00").toLocaleDateString(
        "en-US",
        {
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    );
}

// Supports both "08:00" and "08:00 AM"
function formatTime(time) {

    if (!time) return "";

    if (/AM|PM/i.test(time)) {
        return time;
    }

    const [hours, minutes] = time.split(":");
    const date = new Date();

    date.setHours(Number(hours), Number(minutes));

    return date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit"
    });
}

// =====================================
// SAFE HTML TEXT
// =====================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (character) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

// =====================================
// LOAD CLASSES FROM MONGODB
// =====================================

async function loadClasses() {

    try {

        const data = await apiRequest(API_URL);

        if (!data.success || !Array.isArray(data.classes)) {
            throw new Error("Invalid class data received from backend.");
        }

        // Keep MongoDB _id as the class ID
        classSchedule = data.classes.map(function (item) {

            return {
                ...item,
                id: item._id,
                classDate: normalizeClassDate(item.classDate)
            };

        });

        refreshPage();

    } catch (error) {

        console.error("Load Classes Error:", error);

        classSchedule = [];

        refreshPage();

        Swal.fire({
            icon: "error",
            title: "Unable to Load Classes",
            text: error.message
        });
    }
}

// =====================================
// FILTER CLASSES
// =====================================

function getFilteredClasses() {

    const selectedGrade = gradeFilter.value;
    const selectedStatus = statusFilter.value;

    return classSchedule.filter(function (item) {

        const actualStatus = getClassStatus(item.classDate);

        const gradeMatch =
            selectedGrade === "all" ||
            item.grade === selectedGrade;

        const statusMatch =
            selectedStatus === "all" ||
            actualStatus === selectedStatus;

        return gradeMatch && statusMatch;

    });
}

// =====================================
// UPDATE STATISTICS
// =====================================

function updateStatistics() {

    const total = classSchedule.length;

    const upcoming = classSchedule.filter(
        item => getClassStatus(item.classDate) === "upcoming"
    ).length;

    const completed = classSchedule.filter(
        item => getClassStatus(item.classDate) === "completed"
    ).length;

    document.getElementById("totalClasses").textContent = total;
    document.getElementById("upcomingClasses").textContent = upcoming;
    document.getElementById("completedClasses").textContent = completed;
}

// =====================================
// GENERATE CALENDAR
// =====================================

let currentDate = new Date();

currentDate.setDate(1);

function generateCalendar() {

    calendarDays.innerHTML = "";

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    // Monday-first calendar
    const startingDay = (firstDay + 6) % 7;

    const today = getTodayDate();

    monthYear.textContent = currentDate.toLocaleDateString(
        "en-US",
        {
            month: "long",
            year: "numeric"
        }
    );

    // Empty cells before first date
    for (let i = 0; i < startingDay; i++) {

        const emptyCell = document.createElement("div");
        emptyCell.className = "calendar-day empty";

        calendarDays.appendChild(emptyCell);
    }

    // Generate dates
    for (let day = 1; day <= totalDays; day++) {

        const dateKey = formatDate(year, month, day);

        const dayClasses = getFilteredClasses().filter(
            item => item.classDate === dateKey
        );

        const dayElement = document.createElement("button");

        dayElement.type = "button";
        dayElement.className = "calendar-day";

        dayElement.innerHTML = `
            <span class="day-number">${day}</span>
        `;

        if (dateKey === today) {
            dayElement.classList.add("today");
        }

        if (dayClasses.length > 0) {

            const hasUpcoming = dayClasses.some(
                item => getClassStatus(item.classDate) === "upcoming"
            );

            dayElement.classList.add(
                hasUpcoming ? "upcoming" : "completed"
            );

            dayElement.innerHTML += `
                <span class="day-status">
                    <i class="fas fa-calendar-check"></i>
                    ${dayClasses.length} Class(es)
                </span>

                <span class="day-grade">
                    ${dayClasses.map(item =>
                        escapeHTML(item.grade.replace("Grade ", "G"))
                    ).join(", ")}
                </span>
            `;

            dayElement.addEventListener("click", function () {
                showClassDetails(dayClasses[0]);
            });

        } else {

            dayElement.classList.add("no-class");
            dayElement.disabled = true;

        }

        calendarDays.appendChild(dayElement);
    }

    // Remaining empty cells
    const totalCells = startingDay + totalDays;
    const remainingCells = (7 - (totalCells % 7)) % 7;

    for (let i = 0; i < remainingCells; i++) {

        const emptyCell = document.createElement("div");
        emptyCell.className = "calendar-day empty";

        calendarDays.appendChild(emptyCell);
    }
}

// =====================================
// MONTH NAVIGATION
// =====================================

document.getElementById("prevMonth").addEventListener("click", function () {

    currentDate.setMonth(currentDate.getMonth() - 1);

    generateCalendar();

});

document.getElementById("nextMonth").addEventListener("click", function () {

    currentDate.setMonth(currentDate.getMonth() + 1);

    generateCalendar();

});

// =====================================
// DISPLAY CLASS TABLE
// =====================================

function displayClassTable() {

    const filteredClasses = getFilteredClasses();

    classTableBody.innerHTML = "";

    if (filteredClasses.length === 0) {

        classTableBody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-table">
                    No classes found.
                </td>
            </tr>
        `;

        return;
    }

    filteredClasses.sort(
        (a, b) => a.classDate.localeCompare(b.classDate)
    );

    filteredClasses.forEach(function (item) {

        const status = getClassStatus(item.classDate);

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${formatDisplayDate(item.classDate)}</td>

            <td>${escapeHTML(item.grade)}</td>

            <td>${escapeHTML(item.subject)}</td>

            <td>
                ${formatTime(item.startTime)}
                -
                ${formatTime(item.endTime)}
            </td>

            <td>${escapeHTML(item.location)}</td>

            <td>${escapeHTML(item.lecturer)}</td>

            <td>
                <span class="status-badge status-${status}">
                    ${status.charAt(0).toUpperCase() + status.slice(1)}
                </span>
            </td>

            <td>
                <button class="action-btn view-btn"
                    data-action="view"
                    data-id="${escapeHTML(item.id)}"
                    title="View">
                    <i class="fas fa-eye"></i>
                </button>

                <button class="action-btn edit-btn"
                    data-action="edit"
                    data-id="${escapeHTML(item.id)}"
                    title="Edit">
                    <i class="fas fa-edit"></i>
                </button>

                <button class="action-btn delete-btn"
                    data-action="delete"
                    data-id="${escapeHTML(item.id)}"
                    title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;

        classTableBody.appendChild(row);
    });
}

// =====================================
// REFRESH PAGE
// =====================================

function refreshPage() {

    updateStatistics();

    generateCalendar();

    displayClassTable();
}

// =====================================
// OPEN ADD CLASS MODAL
// =====================================

function openAddModal() {

    classForm.reset();

    document.getElementById("classId").value = "";

    document.getElementById("subject").value = "ICT";

    document.getElementById("formTitle").textContent =
        "Add New ICT Class";

    document.querySelector(".save-btn").innerHTML =
        '<i class="fas fa-save"></i> Save Class';

    classFormModal.classList.add("show");
}

document.getElementById("openAddModal").addEventListener(
    "click",
    openAddModal
);

// =====================================
// CLOSE FORM MODAL
// =====================================

function closeFormModal() {
    classFormModal.classList.remove("show");
}

document.getElementById("closeFormModal").addEventListener(
    "click",
    closeFormModal
);

document.getElementById("cancelForm").addEventListener(
    "click",
    closeFormModal
);

// =====================================
// ADD / UPDATE CLASS USING API
// =====================================

classForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const classId = document.getElementById("classId").value;

    const grade = document.getElementById("grade").value;
    const classDate = document.getElementById("classDate").value;
    const startTime = document.getElementById("startTime").value;
    const endTime = document.getElementById("endTime").value;
    const location = document.getElementById("location").value.trim();
    const lecturer = document.getElementById("lecturer").value.trim();

    // Validate grade
    const allowedGrades = [
        "Grade 6",
        "Grade 7",
        "Grade 8",
        "Grade 9",
        "Grade 10",
        "Grade 11"
    ];

    if (!allowedGrades.includes(grade)) {

        Swal.fire(
            "Invalid Grade",
            "Only Grade 6 to Grade 11 classes are allowed.",
            "warning"
        );

        return;
    }

    // Validate required values
    if (!classDate || !startTime || !endTime || !location || !lecturer) {

        Swal.fire(
            "Missing Details",
            "Please fill in all class details.",
            "warning"
        );

        return;
    }

    // Validate time
    if (endTime <= startTime) {

        Swal.fire(
            "Invalid Time",
            "End time must be later than start time.",
            "warning"
        );

        return;
    }

    // Check duplicate grade/date in currently loaded data
    const duplicateClass = classSchedule.some(function (item) {

        return (
            item.grade === grade &&
            item.classDate === classDate &&
            item.id !== classId
        );

    });

    if (duplicateClass) {

        Swal.fire(
            "Class Already Exists",
            "A class is already scheduled for this grade on this date.",
            "warning"
        );

        return;
    }

    // Data sent to backend
    const classData = {
        grade: grade,
        subject: "ICT",
        classDate: classDate,
        startTime: startTime,
        endTime: endTime,
        location: location,
        lecturer: lecturer
    };

    const saveButton = document.querySelector(".save-btn");

    saveButton.disabled = true;

    try {

        if (classId) {

            // UPDATE existing MongoDB record
            await apiRequest(
                `${API_URL}/${classId}`,
                "PUT",
                classData
            );

        } else {

            // ADD new MongoDB record
            await apiRequest(
                API_URL,
                "POST",
                classData
            );

        }

        closeFormModal();

        // Reload latest records from MongoDB
        await loadClasses();

        Swal.fire({
            icon: "success",
            title: classId ? "Class Updated!" : "Class Added!",
            text: classId
                ? "Class details updated successfully."
                : "New ICT class saved successfully.",
            confirmButtonColor: "#64141A"
        });

    } catch (error) {

        console.error("Save Class Error:", error);

        Swal.fire({
            icon: "error",
            title: "Unable to Save Class",
            text: error.message
        });

    } finally {

        saveButton.disabled = false;

    }

});

// =====================================
// VIEW / EDIT / DELETE ACTIONS
// =====================================

classTableBody.addEventListener("click", function (event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    const selectedClass = classSchedule.find(
        item => item.id === id
    );

    if (!selectedClass) return;

    if (action === "view") {
        showClassDetails(selectedClass);
    }

    if (action === "edit") {
        editClass(selectedClass);
    }

    if (action === "delete") {
        deleteClass(id);
    }

});

// =====================================
// EDIT CLASS
// =====================================

function editClass(item) {

    document.getElementById("classId").value = item.id;

    document.getElementById("grade").value = item.grade;
    document.getElementById("subject").value = "ICT";
    document.getElementById("classDate").value = item.classDate;
    document.getElementById("startTime").value = item.startTime;
    document.getElementById("endTime").value = item.endTime;
    document.getElementById("location").value = item.location;
    document.getElementById("lecturer").value = item.lecturer;

    document.getElementById("formTitle").textContent =
        "Edit ICT Class";

    document.querySelector(".save-btn").innerHTML =
        '<i class="fas fa-save"></i> Update Class';

    classFormModal.classList.add("show");
}

// =====================================
// DELETE CLASS USING API
// =====================================

function deleteClass(id) {

    Swal.fire({

        title: "Delete Class?",
        text: "Are you sure you want to delete this class?",
        icon: "warning",

        showCancelButton: true,

        confirmButtonColor: "#64141A",
        cancelButtonColor: "#1769AA",

        confirmButtonText: "Yes, Delete",
        cancelButtonText: "Cancel"

    }).then(async function (result) {

        if (!result.isConfirmed) return;

        try {

            // Delete MongoDB record
            await apiRequest(
                `${API_URL}/${id}`,
                "DELETE"
            );

            // Reload latest records from MongoDB
            await loadClasses();

            Swal.fire({
                icon: "success",
                title: "Deleted!",
                text: "Class deleted successfully.",
                confirmButtonColor: "#64141A"
            });

        } catch (error) {

            console.error("Delete Class Error:", error);

            Swal.fire({
                icon: "error",
                title: "Unable to Delete Class",
                text: error.message
            });

        }

    });
}

// =====================================
// CLASS DETAILS MODAL
// =====================================

function showClassDetails(item) {

    const status = getClassStatus(item.classDate);

    document.getElementById("detailsTitle").textContent =
        item.grade + " ICT Class";

    document.getElementById("detailsDate").textContent =
        formatDisplayDate(item.classDate);

    document.getElementById("detailsGrade").textContent =
        item.grade;

    document.getElementById("detailsSubject").textContent =
        item.subject;

    document.getElementById("detailsTime").textContent =
        formatTime(item.startTime) + " - " + formatTime(item.endTime);

    document.getElementById("detailsLocation").textContent =
        item.location;

    document.getElementById("detailsLecturer").textContent =
        item.lecturer;

    const statusElement = document.getElementById("detailsStatus");

    statusElement.textContent =
        status.charAt(0).toUpperCase() + status.slice(1);

    statusElement.style.color =
        status === "completed" ? "#159B61" : "#F87800";

    detailsModal.classList.add("show");
}

function closeDetailsModal() {
    detailsModal.classList.remove("show");
}

document.getElementById("closeDetailsModal").addEventListener(
    "click",
    closeDetailsModal
);

document.getElementById("detailsOk").addEventListener(
    "click",
    closeDetailsModal
);

// =====================================
// CLOSE MODALS WHEN CLICKING OUTSIDE
// =====================================

classFormModal.addEventListener("click", function (event) {

    if (event.target === classFormModal) {
        closeFormModal();
    }

});

detailsModal.addEventListener("click", function (event) {

    if (event.target === detailsModal) {
        closeDetailsModal();
    }

});

// =====================================
// FILTER EVENTS
// =====================================

gradeFilter.addEventListener("change", refreshPage);

statusFilter.addEventListener("change", refreshPage);

// =====================================
// MOBILE SIDEBAR
// =====================================

const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");

function openSidebar() {
    sidebar.classList.add("show");
    sidebarOverlay.classList.add("show");
}

function closeSidebar() {
    sidebar.classList.remove("show");
    sidebarOverlay.classList.remove("show");
}

menuToggle.addEventListener("click", function () {

    if (sidebar.classList.contains("show")) {
        closeSidebar();
    } else {
        openSidebar();
    }

});

sidebarOverlay.addEventListener("click", closeSidebar);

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

const logoutButton = document.getElementById("logoutBtn");

if (logoutButton) {
    logoutButton.addEventListener("click", handleLogout);
}
// =====================================
// ESCAPE KEY
// =====================================

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {
        closeFormModal();
        closeDetailsModal();
        closeSidebar();
    }

});

// =====================================
// INITIALIZE PAGE
// =====================================

// Load classes from MongoDB when page opens
loadClasses();
