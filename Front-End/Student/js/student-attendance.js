
// =====================================
// EDU CORTEX - STUDENT ATTENDANCE
// CONNECTED TO MONGODB ATLAS
// =====================================


// =====================================
// 1. API CONFIGURATION
// =====================================

const ATTENDANCE_API_URL =
    "http://localhost:5000/api/attendance/my-attendance";


// =====================================
// 2. STUDENT INFORMATION
// =====================================

const studentDetails = (() => {
    try {
        return JSON.parse(
            localStorage.getItem("studentDetails") || "{}"
        );
    } catch (error) {
        return {};
    }
})();

const studentData = (() => {
    try {
        return JSON.parse(
            localStorage.getItem("studentData") || "{}"
        );
    } catch (error) {
        return {};
    }
})();

const studentName =
    localStorage.getItem("studentName") ||
    studentDetails.fullName ||
    studentData.fullName ||
    "Student";

const topStudentName = document.getElementById("topStudentName");

if (topStudentName) {
    topStudentName.textContent = studentName;
}


// =====================================
// 3. ATTENDANCE VARIABLES
// =====================================

let attendanceRecords = {};
let attendanceList = [];


// =====================================
// 4. GET STUDENT TOKEN
// =====================================

function getStudentToken() {

    return (
        localStorage.getItem("studentToken") ||
        sessionStorage.getItem("studentToken")
    );

}


// =====================================
// 5. LOAD ATTENDANCE FROM DATABASE
// =====================================

async function loadMyAttendance() {

    const token = getStudentToken();

    // Check student login
    if (!token) {

        Swal.fire({
            icon: "warning",
            title: "Login Required",
            text: "Please login again to view your attendance.",
            confirmButtonColor: "#1769AA"
        }).then(() => {

            window.location.href = "login.html";

        });

        return;
    }

    try {

        const response = await fetch(ATTENDANCE_API_URL, {

            method: "GET",

            headers: {
                "Authorization": `Bearer ${token}`,
                "Accept": "application/json"
            }

        });

        // Read backend response
        const result = await response.json();

        if (!response.ok || !result.success) {

            throw new Error(
                result.message || "Unable to load attendance records."
            );

        }

        // Store database records
        attendanceList = Array.isArray(result.attendance)
            ? result.attendance
            : [];

        // Clear previous records
        attendanceRecords = {};

        // Convert database records into calendar records
        attendanceList.forEach(record => {

            // Preserve the date portion from the backend ISO date
            const dateKey = String(record.attendanceDate).slice(0, 10);

            const status = String(record.status).toLowerCase();

            if (!dateKey || dateKey.length !== 10) {
                return;
            }

            if (!attendanceRecords[dateKey]) {

                attendanceRecords[dateKey] = {
                    status: status,
                    time: record.classTime || "Not specified",
                    subject: record.subject || ""
                };

            } else {

                // If at least one class is Absent,
                // show the date as Absent in the calendar.
                if (status === "absent") {

                    attendanceRecords[dateKey].status = "absent";

                }

                // Add additional class information
                attendanceRecords[dateKey].time +=
                    ", " + (record.classTime || "Not specified");

                attendanceRecords[dateKey].subject +=
                    ", " + (record.subject || "");

            }

        });

        // Update summary and calendar
        updateSummary();

        generateCalendar();

        console.log("Student Attendance Loaded:", result);

    } catch (error) {

        console.error("Attendance Loading Error:", error);

        Swal.fire({
            icon: "error",
            title: "Loading Failed",
            text: error.message,
            confirmButtonColor: "#1769AA"
        });

    }

}


// =====================================
// 6. ATTENDANCE SUMMARY
// =====================================

function updateSummary() {

    const total = attendanceList.length;

    const present = attendanceList.filter(record =>
        String(record.status).toLowerCase() === "present"
    ).length;

    const absent = attendanceList.filter(record =>
        String(record.status).toLowerCase() === "absent"
    ).length;

    const percentage = total > 0
        ? Math.round((present / total) * 100)
        : 0;

    document.getElementById("totalClasses").textContent = total;

    document.getElementById("presentCount").textContent = present;

    document.getElementById("absentCount").textContent = absent;

    document.getElementById("attendanceRate").textContent =
        percentage + "%";

}


// =====================================
// 7. CALENDAR ELEMENTS
// =====================================

const calendarDays = document.getElementById("calendarDays");

const monthYear = document.getElementById("monthYear");

const prevMonth = document.getElementById("prevMonth");

const nextMonth = document.getElementById("nextMonth");


// Start with current month
let currentDate = new Date();

currentDate.setDate(1);


// =====================================
// 8. FORMAT DATE
// =====================================

function formatDate(year, month, day) {

    const formattedMonth = String(month + 1).padStart(2, "0");

    const formattedDay = String(day).padStart(2, "0");

    return `${year}-${formattedMonth}-${formattedDay}`;

}


// =====================================
// 9. GENERATE CALENDAR
// =====================================

function generateCalendar() {

    if (!calendarDays || !monthYear) {
        return;
    }

    calendarDays.innerHTML = "";

    const year = currentDate.getFullYear();

    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();

    const totalDays = new Date(year, month + 1, 0).getDate();

    // Convert Sunday-first to Monday-first
    const startingDay = (firstDay + 6) % 7;

    const today = new Date();

    // Month and year heading
    monthYear.textContent = currentDate.toLocaleDateString("en-US", {

        month: "long",

        year: "numeric"

    });


    // Empty cells before first day
    for (let i = 0; i < startingDay; i++) {

        const emptyCell = document.createElement("div");

        emptyCell.className = "calendar-day empty";

        calendarDays.appendChild(emptyCell);

    }


    // Generate calendar dates
    for (let day = 1; day <= totalDays; day++) {

        const dateKey = formatDate(year, month, day);

        const record = attendanceRecords[dateKey];

        const dayElement = document.createElement("button");

        dayElement.type = "button";

        dayElement.className = "calendar-day";

        dayElement.innerHTML = `
            <span class="day-number">${day}</span>
        `;


        // Today's date
        if (
            today.getFullYear() === year &&
            today.getMonth() === month &&
            today.getDate() === day
        ) {

            dayElement.classList.add("today");

        }


        // PRESENT
        if (record && record.status === "present") {

            dayElement.classList.add("present");

            dayElement.innerHTML += `
                <span class="day-status">
                    <i class="fas fa-check"></i> Present
                </span>
            `;

            dayElement.setAttribute(
                "aria-label",
                `${dateKey}: Present`
            );

            dayElement.addEventListener("click", function () {

                showAttendanceDetails(dateKey, record);

            });

        }


        // ABSENT
        else if (record && record.status === "absent") {

            dayElement.classList.add("absent");

            dayElement.innerHTML += `
                <span class="day-status">
                    <i class="fas fa-times"></i> Absent
                </span>
            `;

            dayElement.setAttribute(
                "aria-label",
                `${dateKey}: Absent`
            );

            dayElement.addEventListener("click", function () {

                showAttendanceDetails(dateKey, record);

            });

        }


        // NO RECORD
        else {

            dayElement.classList.add("no-record");

            dayElement.disabled = true;

            dayElement.setAttribute(
                "aria-label",
                `No attendance record for ${dateKey}`
            );

        }

        calendarDays.appendChild(dayElement);

    }

}


// =====================================
// 10. MONTH NAVIGATION
// =====================================

if (prevMonth) {

    prevMonth.addEventListener("click", function () {

        currentDate.setMonth(currentDate.getMonth() - 1);

        generateCalendar();

    });

}


if (nextMonth) {

    nextMonth.addEventListener("click", function () {

        currentDate.setMonth(currentDate.getMonth() + 1);

        generateCalendar();

    });

}


// =====================================
// 11. ATTENDANCE DETAILS MODAL
// =====================================

const attendanceModal = document.getElementById("attendanceModal");

const modalIcon = document.getElementById("modalIcon");

const modalTitle = document.getElementById("modalTitle");

const modalDate = document.getElementById("modalDate");

const modalTime = document.getElementById("modalTime");

const modalStatus = document.getElementById("modalStatus");


// =====================================
// SHOW ATTENDANCE DETAILS
// =====================================

function showAttendanceDetails(dateKey, record) {

    const selectedDate = new Date(dateKey + "T00:00:00");

    const formattedDate = selectedDate.toLocaleDateString("en-US", {

        weekday: "long",

        year: "numeric",

        month: "long",

        day: "numeric"

    });

    modalDate.textContent = formattedDate;

    // Display subject and class time
    const subjectText = record.subject
        ? record.subject
        : "Subject not specified";

    const timeText = record.time || "Not specified";

    modalTime.textContent = `${subjectText} | ${timeText}`;

    modalIcon.classList.remove("absent-modal-icon");


    // PRESENT
    if (record.status === "present") {

        modalTitle.textContent = "Present";

        modalStatus.textContent = "Present";

        modalStatus.style.color = "#159B61";

        modalIcon.innerHTML = `
            <i class="fas fa-check-circle"></i>
        `;

    }


    // ABSENT
    else {

        modalTitle.textContent = "Absent";

        modalStatus.textContent = "Absent";

        modalStatus.style.color = "#E04444";

        modalIcon.classList.add("absent-modal-icon");

        modalIcon.innerHTML = `
            <i class="fas fa-times-circle"></i>
        `;

    }

    attendanceModal.classList.add("show");

}


// =====================================
// 12. CLOSE ATTENDANCE MODAL
// =====================================

function closeAttendanceModal() {

    if (attendanceModal) {

        attendanceModal.classList.remove("show");

    }

}


const closeModalBtn = document.getElementById("closeModal");

const modalOkBtn = document.getElementById("modalOk");


if (closeModalBtn) {

    closeModalBtn.addEventListener(
        "click",
        closeAttendanceModal
    );

}


if (modalOkBtn) {

    modalOkBtn.addEventListener(
        "click",
        closeAttendanceModal
    );

}


// Close when clicking outside modal
if (attendanceModal) {

    attendanceModal.addEventListener("click", function (event) {

        if (event.target === attendanceModal) {

            closeAttendanceModal();

        }

    });

}


// =====================================
// 13. MOBILE SIDEBAR
// =====================================

const sidebar = document.getElementById("sidebar");

const menuToggle = document.getElementById("menuToggle");

const sidebarOverlay = document.getElementById("sidebarOverlay");


function openSidebar() {

    if (sidebar) {
        sidebar.classList.add("show");
    }

    if (sidebarOverlay) {
        sidebarOverlay.classList.add("show");
    }

}


function closeSidebar() {

    if (sidebar) {
        sidebar.classList.remove("show");
    }

    if (sidebarOverlay) {
        sidebarOverlay.classList.remove("show");
    }

}


if (menuToggle) {

    menuToggle.addEventListener("click", openSidebar);

}


if (sidebarOverlay) {

    sidebarOverlay.addEventListener("click", closeSidebar);

}


// =====================================
// 14. ESCAPE KEY
// =====================================

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {

        closeAttendanceModal();

        closeSidebar();

    }

});


// =====================================
// 15. LOGOUT
// =====================================

const logoutBtn = document.getElementById("logoutBtn");


if (logoutBtn) {

    logoutBtn.addEventListener("click", function (event) {

        event.preventDefault();

        Swal.fire({

            title: "Are you sure?",

            text: "Do you want to logout from Edu Cortex?",

            icon: "warning",

            showCancelButton: true,

            confirmButtonColor: "#F87800",

            cancelButtonColor: "#001663",

            confirmButtonText: "Yes, Logout",

            cancelButtonText: "Cancel"

        }).then((result) => {

            if (result.isConfirmed) {

                // Clear student login information
                localStorage.removeItem("studentName");

                localStorage.removeItem("studentToken");

                localStorage.removeItem("studentData");

                localStorage.removeItem("studentDetails");

                sessionStorage.removeItem("studentToken");

                sessionStorage.removeItem("studentData");

                window.location.href = "../login.html";

            }

        });

    });

}


// =====================================
// 16. INITIALIZE STUDENT ATTENDANCE
// =====================================

// Load database records when page opens
loadMyAttendance();
