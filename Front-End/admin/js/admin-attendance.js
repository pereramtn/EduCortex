
// ==========================================
// EDU CORTEX - ADMIN ATTENDANCE PAGE
// ==========================================

// Correct Backend API URL
const STUDENT_API_URL = "http://localhost:5000/api/students/all";

// ==========================================
// 1. GET HTML ELEMENTS
// ==========================================

const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");

const attendanceDate = document.getElementById("attendanceDate");
const gradeSelect = document.getElementById("gradeSelect");
const subjectSelect = document.getElementById("subjectSelect");

const loadStudentsBtn = document.getElementById("loadStudentsBtn");
const attendanceTableBody = document.getElementById("attendanceTableBody");

const totalStudents = document.getElementById("totalStudents");
const presentStudents = document.getElementById("presentStudents");
const absentStudents = document.getElementById("absentStudents");
const attendanceRate = document.getElementById("attendanceRate");

const summaryPresent = document.getElementById("summaryPresent");
const summaryAbsent = document.getElementById("summaryAbsent");
const summaryUnmarked = document.getElementById("summaryUnmarked");

const studentCountLabel = document.getElementById("studentCountLabel");
const classInfoText = document.getElementById("classInfoText");

const markAllPresentBtn = document.getElementById("markAllPresentBtn");
const resetAttendanceBtn = document.getElementById("resetAttendanceBtn");
const saveAttendanceBtn = document.getElementById("saveAttendanceBtn");

const logoutBtn = document.getElementById("logoutBtn");
const adminName = document.getElementById("adminName");

const historyGradeFilter = document.getElementById("historyGradeFilter");
const historyDateFilter = document.getElementById("historyDateFilter");
const filterHistoryBtn = document.getElementById("filterHistoryBtn");
const attendanceHistoryBody = document.getElementById("attendanceHistoryBody");

const historyModal = document.getElementById("historyModal");
const historyModalDate = document.getElementById("historyModalDate");
const historyModalContent = document.getElementById("historyModalContent");
const closeHistoryModal = document.getElementById("closeHistoryModal");
const historyModalOk = document.getElementById("historyModalOk");

// ==========================================
// 2. GLOBAL DATA
// ==========================================

let loadedStudents = [];
let attendanceHistory = [];

// ==========================================
// 3. GET ADMIN TOKEN
// ==========================================

function getAdminToken() {
    return (
        localStorage.getItem("adminToken") ||
        sessionStorage.getItem("adminToken")
    );
}

// ==========================================
// 4. GET ADMIN NAME
// ==========================================

function loadAdminDetails() {
    try {
        const adminData =
            JSON.parse(localStorage.getItem("adminData")) ||
            JSON.parse(sessionStorage.getItem("adminData")) ||
            {};

        if (adminName && adminData.fullName) {
            adminName.textContent = adminData.fullName;
        } else if (adminName && adminData.name) {
            adminName.textContent = adminData.name;
        } else if (adminName && adminData.email) {
            adminName.textContent = adminData.email;
        }

    } catch (error) {
        console.log("Admin details are not available.");
    }
}

// ==========================================
// 5. SIDEBAR MENU
// ==========================================

if (menuToggle && sidebar) {

    menuToggle.addEventListener("click", () => {

        sidebar.classList.toggle("show");

        if (sidebarOverlay) {
            sidebarOverlay.classList.toggle("show");
        }

    });

}

if (sidebarOverlay) {

    sidebarOverlay.addEventListener("click", () => {

        sidebar.classList.remove("show");
        sidebarOverlay.classList.remove("show");

    });

}

// ==========================================
// 6. SET TODAY'S DATE
// ==========================================

function setTodayDate() {

    if (!attendanceDate) return;

    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    attendanceDate.value = `${year}-${month}-${day}`;

}

setTodayDate();

// ==========================================
// 7. SHOW EMPTY TABLE
// ==========================================

function showEmptyTable(message) {

    if (!attendanceTableBody) return;

    attendanceTableBody.innerHTML = `
        <tr>
            <td colspan="5" class="empty-table">
                <i class="fas fa-users"></i>
                <p>${message}</p>
            </td>
        </tr>
    `;

    loadedStudents = [];

    updateAttendanceCounts();

    if (studentCountLabel) {
        studentCountLabel.textContent = "0 Students";
    }

}

// ==========================================
// 8. LOAD STUDENTS FROM BACKEND
// ==========================================

async function loadStudents() {

    const selectedDate = attendanceDate.value;
    const selectedGrade = gradeSelect.value;

    // Check date
    if (!selectedDate) {

        Swal.fire({
            icon: "warning",
            title: "Select Date",
            text: "Please select the class date."
        });

        return;
    }

    // Check grade
    if (!selectedGrade) {

        Swal.fire({
            icon: "warning",
            title: "Select Grade",
            text: "Please select a grade."
        });

        return;
    }

    // Get admin token
    const token = getAdminToken();

    if (!token) {

        Swal.fire({
            icon: "error",
            title: "Login Required",
            text: "Admin login token was not found. Please login again."
        });

        return;
    }

    // Loading button
    loadStudentsBtn.disabled = true;

    loadStudentsBtn.innerHTML =
        '<i class="fas fa-spinner fa-spin"></i> Loading...';

    try {

        // Send GET request to backend
        const response = await fetch(STUDENT_API_URL, {

            method: "GET",

            headers: {
                "Authorization": `Bearer ${token}`,
                "Accept": "application/json"
            }

        });

        // Read response as text first
        const responseText = await response.text();

        let result;

        // Safely convert response to JSON
        try {

            result = JSON.parse(responseText);

        } catch (parseError) {

            console.error("Invalid server response:", responseText);

            throw new Error(
                "Server returned HTML instead of JSON. Please check the API URL and backend server."
            );

        }

        // Check HTTP response
        if (!response.ok) {

            throw new Error(
                result.message || "Unable to load students."
            );

        }

        // Check API success
        if (result.success === false) {

            throw new Error(
                result.message || "Student loading failed."
            );

        }

        // Get student array
        let students = [];

        if (Array.isArray(result.students)) {

            students = result.students;

        } else if (Array.isArray(result.data)) {

            students = result.data;

        } else if (Array.isArray(result)) {

            students = result;

        } else {

            throw new Error("Student list was not found in the server response.");

        }

        // Filter selected grade and active students
        const filteredStudents = students.filter(student => {

            const studentGrade = student.grade || "";

            const studentStatus = String(
                student.status || "Active"
            ).toLowerCase();

            return (
                studentGrade === selectedGrade &&
                studentStatus === "active"
            );

        });

        // Store filtered students
        loadedStudents = filteredStudents.map(student => ({

            id: student._id || student.id,

            fullName: student.fullName || "Unknown Student",

            email: student.email || "No email",

            grade: student.grade || selectedGrade,

            status: "Not Marked"

        }));

        // Display students
        if (loadedStudents.length > 0) {

            displayStudents();

        } else {

            showEmptyTable(
                "No active students found for the selected grade."
            );

        }

        // Update class information
        if (classInfoText) {

            classInfoText.textContent =
                `${selectedGrade} | ${subjectSelect.value} | ${selectedDate} | ${loadedStudents.length} registered students`;

        }

        console.log("Students loaded successfully:", loadedStudents);

        Swal.fire({
            icon: "success",
            title: "Students Loaded",
            text: `${loadedStudents.length} students found for ${selectedGrade}.`,
            timer: 1800,
            showConfirmButton: false
        });

    } catch (error) {

        console.error("Load students error:", error);

        showEmptyTable("Unable to load students from the backend.");

        Swal.fire({
            icon: "error",
            title: "Student Loading Failed",
            text: error.message
        });

    } finally {

        loadStudentsBtn.disabled = false;

        loadStudentsBtn.innerHTML =
            '<i class="fas fa-search"></i> Load Students';

    }

}

// ==========================================
// 9. DISPLAY STUDENTS
// ==========================================

function displayStudents() {

    attendanceTableBody.innerHTML = "";

    if (loadedStudents.length === 0) {

        showEmptyTable("No students available.");

        return;

    }

    loadedStudents.forEach((student, index) => {

        const row = document.createElement("tr");

        row.dataset.studentId = student.id || "";

        row.innerHTML = `
            <td>${index + 1}</td>

            <td class="student-name"></td>

            <td class="student-email"></td>

            <td class="student-grade"></td>

            <td>
                <select class="attendance-status status-unmarked">
                    <option value="Not Marked" selected>Not Marked</option>
                    <option value="Present">Present</option>
                    <option value="Absent">Absent</option>
                </select>
            </td>
        `;

        row.querySelector(".student-name").textContent = student.fullName;
        row.querySelector(".student-email").textContent = student.email;
        row.querySelector(".student-grade").textContent = student.grade;

        attendanceTableBody.appendChild(row);

    });

    if (studentCountLabel) {

        studentCountLabel.textContent =
            `${loadedStudents.length} Students`;

    }

    updateAttendanceCounts();

}

// ==========================================
// 10. UPDATE STATUS COLORS
// ==========================================

function updateStatusColor(select) {

    select.classList.remove(
        "status-present",
        "status-absent",
        "status-unmarked"
    );

    if (select.value === "Present") {

        select.classList.add("status-present");

    } else if (select.value === "Absent") {

        select.classList.add("status-absent");

    } else {

        select.classList.add("status-unmarked");

    }

}

// ==========================================
// 11. UPDATE ATTENDANCE COUNTS
// ==========================================

function updateAttendanceCounts() {

    const statusSelects = document.querySelectorAll(
        "#attendanceTableBody .attendance-status"
    );

    let present = 0;
    let absent = 0;
    let unmarked = 0;

    statusSelects.forEach(select => {

        if (select.value === "Present") {

            present++;

        } else if (select.value === "Absent") {

            absent++;

        } else {

            unmarked++;

        }

    });

    const total = statusSelects.length;

    const rate = total > 0
        ? Math.round((present / total) * 100)
        : 0;

    if (totalStudents) totalStudents.textContent = total;

    if (presentStudents) presentStudents.textContent = present;

    if (absentStudents) absentStudents.textContent = absent;

    if (attendanceRate) attendanceRate.textContent = `${rate}%`;

    if (summaryPresent) summaryPresent.textContent = present;

    if (summaryAbsent) summaryAbsent.textContent = absent;

    if (summaryUnmarked) summaryUnmarked.textContent = unmarked;

    if (studentCountLabel) {
        studentCountLabel.textContent = `${total} Students`;
    }

}

// ==========================================
// 12. STATUS CHANGE
// ==========================================

if (attendanceTableBody) {

    attendanceTableBody.addEventListener("change", event => {

        if (event.target.classList.contains("attendance-status")) {

            updateStatusColor(event.target);

            updateAttendanceCounts();

        }

    });

}

// ==========================================
// 13. LOAD STUDENTS BUTTON
// ==========================================

if (loadStudentsBtn) {

    loadStudentsBtn.addEventListener("click", loadStudents);

}

// ==========================================
// 14. MARK ALL PRESENT
// ==========================================

if (markAllPresentBtn) {

    markAllPresentBtn.addEventListener("click", () => {

        const selects = document.querySelectorAll(
            "#attendanceTableBody .attendance-status"
        );

        if (selects.length === 0) {

            Swal.fire({
                icon: "warning",
                title: "No Students",
                text: "Please load students first."
            });

            return;

        }

        selects.forEach(select => {

            select.value = "Present";

            updateStatusColor(select);

        });

        updateAttendanceCounts();

    });

}

// ==========================================
// 15. RESET ATTENDANCE
// ==========================================

if (resetAttendanceBtn) {

    resetAttendanceBtn.addEventListener("click", () => {

        const selects = document.querySelectorAll(
            "#attendanceTableBody .attendance-status"
        );

        selects.forEach(select => {

            select.value = "Not Marked";

            updateStatusColor(select);

        });

        updateAttendanceCounts();

    });

}


// ==========================================
// 16. SAVE ATTENDANCE - MONGODB ATLAS
// ==========================================

const SAVE_ATTENDANCE_API_URL =
    "http://localhost:5000/api/attendance/save";

if (saveAttendanceBtn) {

    saveAttendanceBtn.addEventListener("click", async () => {

        const selectedDate = attendanceDate.value;
        const selectedGrade = gradeSelect.value;
        const selectedSubject = subjectSelect.value;

        // Check required fields
        if (!selectedDate || !selectedGrade || !selectedSubject) {

            Swal.fire({
                icon: "warning",
                title: "Missing Information",
                text: "Please select date, grade and subject."
            });

            return;
        }

        // Check admin token
        const token = getAdminToken();

        if (!token) {

            Swal.fire({
                icon: "error",
                title: "Login Required",
                text: "Admin login token not found. Please login again."
            });

            return;
        }

        // Get student rows
        const rows = attendanceTableBody.querySelectorAll(
            "tr[data-student-id]"
        );

        if (rows.length === 0) {

            Swal.fire({
                icon: "warning",
                title: "No Students",
                text: "Please load students before saving."
            });

            return;
        }

        // Prepare attendance records
        const records = [];

        let hasUnmarked = false;

        rows.forEach(row => {

            const statusSelect = row.querySelector(
                ".attendance-status"
            );

            if (!statusSelect) return;

            if (statusSelect.value === "Not Marked") {
                hasUnmarked = true;
            }

            records.push({
                studentId: row.dataset.studentId,
                status: statusSelect.value
            });

        });

        // Check unmarked students
        if (hasUnmarked) {

            Swal.fire({
                icon: "warning",
                title: "Attendance Not Completed",
                text: "Please mark all students as Present or Absent."
            });

            return;
        }

        // Attendance data
        const attendanceData = {
            attendanceDate: selectedDate,
            grade: selectedGrade,
            subject: selectedSubject,
            classTime: "",
            records: records
        };

        try {

            // Disable save button
            saveAttendanceBtn.disabled = true;

            saveAttendanceBtn.innerHTML =
                '<i class="fas fa-spinner fa-spin"></i> Saving...';

            // Send attendance to backend
            const response = await fetch(SAVE_ATTENDANCE_API_URL, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`,
                    "Accept": "application/json"
                },

                body: JSON.stringify(attendanceData)

            });

            // Read server response
            const responseText = await response.text();

            let result;

            try {
                result = JSON.parse(responseText);
            } catch (error) {
                throw new Error(
                    "Backend returned an invalid response. Please check the server."
                );
            }

            // Check response
            if (!response.ok || !result.success) {

                throw new Error(
                    result.message || "Attendance saving failed."
                );

            }

            // Success message
            console.log("Attendance Saved:", result);

            Swal.fire({
                icon: "success",
                title: "Attendance Saved!",
                text: "Attendance successfully saved to MongoDB Atlas.",
                confirmButtonColor: "#1769AA"
            });

        } catch (error) {

            console.error("Save Attendance Error:", error);

            Swal.fire({
                icon: "error",
                title: "Saving Failed",
                text: error.message
            });

        } finally {

            // Restore button
            saveAttendanceBtn.disabled = false;

            saveAttendanceBtn.innerHTML =
                '<i class="fas fa-save"></i> Save Attendance';

        }

    });

}


// ==========================================
// 17. HISTORY FILTER - TEMPORARY
// ==========================================

if (filterHistoryBtn) {

    filterHistoryBtn.addEventListener("click", () => {

        Swal.fire({
            icon: "info",
            title: "Attendance History",
            text: "History will be available after connecting the Attendance MongoDB backend."
        });

    });

}

// ==========================================
// 18. HISTORY MODAL
// ==========================================

function closeModal() {

    if (historyModal) {

        historyModal.classList.remove("show");

    }

}

if (closeHistoryModal) {

    closeHistoryModal.addEventListener("click", closeModal);

}

if (historyModalOk) {

    historyModalOk.addEventListener("click", closeModal);

}

if (historyModal) {

    historyModal.addEventListener("click", event => {

        if (event.target === historyModal) {

            closeModal();

        }

    });

}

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
 const logoutButton = document.getElementById("logoutBtn");

if (logoutButton) {
    logoutButton.addEventListener("click", handleLogout);
}

// ==========================================
// 20. INITIALIZE PAGE
// ==========================================

loadAdminDetails();

updateAttendanceCounts();

console.log("Edu Cortex Attendance Page Loaded Successfully.");
