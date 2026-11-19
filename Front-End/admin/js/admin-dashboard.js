
// ==========================================
// EDU CORTEX - ADMIN DASHBOARD
// ==========================================

// API URLS
const API_BASE_URL = "http://localhost:5000/api";

const STUDENT_API = `${API_BASE_URL}/students`;
const CLASS_API = `${API_BASE_URL}/classes`;
const PAYMENT_API = `${API_BASE_URL}/payments`;
const ASSIGNMENT_API = `${API_BASE_URL}/assignments`;
const ATTENDANCE_API = `${API_BASE_URL}/attendance`;


// ==========================================
// 1. AUTHENTICATION
// ==========================================

const adminToken =
    localStorage.getItem("adminToken") ||
    sessionStorage.getItem("adminToken");

if (!adminToken) {

    Swal.fire({
        icon: "warning",
        title: "Login Required",
        text: "Please login as administrator.",
        confirmButtonColor: "#F87800"
    }).then(() => {
        window.location.href = "admin-login.html";
    });

}


// ==========================================
// 2. DOM ELEMENTS
// ==========================================

const totalStudentsElement =
    document.getElementById("totalStudents");

const totalClassesElement =
    document.getElementById("totalClasses");

const monthlyIncomeElement =
    document.getElementById("monthlyIncome");

const attendanceRateElement =
    document.getElementById("attendanceRate");

const totalAssignmentsElement =
    document.getElementById("totalAssignments");

const totalSubmissionsElement =
    document.getElementById("totalSubmissions");

const pendingSubmissionsElement =
    document.getElementById("pendingSubmissions");

const recentStudentsTable =
    document.getElementById("recentStudentsTable");

const recentPaymentsTable =
    document.getElementById("recentPaymentsTable");

const upcomingClassesList =
    document.getElementById("upcomingClassesList");

const refreshButton =
    document.getElementById("refreshDashboard");

const sidebar =
    document.getElementById("sidebar");

const menuToggle =
    document.getElementById("menuToggle");

const sidebarOverlay =
    document.getElementById("sidebarOverlay");

const logoutButton =
    document.getElementById("logoutBtn");


// ==========================================
// 3. GLOBAL DATA
// ==========================================

let studentsData = [];
let classesData = [];
let paymentsData = [];

let paymentChartInstance = null;
let studentChartInstance = null;


// ==========================================
// 4. API HEADERS
// ==========================================

function getHeaders() {

    return {
        "Authorization": `Bearer ${adminToken}`,
        "Content-Type": "application/json"
    };

}


// ==========================================
// 5. API REQUEST HELPER
// ==========================================

async function fetchAPI(url) {

    const response = await fetch(url, {
        method: "GET",
        headers: getHeaders()
    });

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.message || "Failed to load dashboard data."
        );

    }

    return data;

}


// ==========================================
// 6. HELPER FUNCTIONS
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]
    );

}


function formatCurrency(amount) {

    return "Rs. " + Number(amount || 0).toLocaleString(
        "en-LK",
        {
            maximumFractionDigits: 2
        }
    );

}


function getPaymentStatus(payment) {

    return payment.paymentStatus ||
        payment.status ||
        "Pending";

}


function formatDate(dateValue) {

    if (!dateValue) return "Date unavailable";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

}


function getMonthName(monthIndex) {

    return new Date(
        new Date().getFullYear(),
        monthIndex,
        1
    ).toLocaleString("en-US", {
        month: "short"
    });

}


function showTableMessage(element, columns, message) {

    if (!element) return;

    element.innerHTML = `
        <tr>
            <td colspan="${columns}" class="loading-cell">
                ${escapeHTML(message)}
            </td>
        </tr>
    `;

}


// ==========================================
// 7. LOAD STUDENTS
// ==========================================

async function loadStudents() {

    try {

        const data = await fetchAPI(
            `${STUDENT_API}/all`
        );

        studentsData = data.students || [];

        // Total students
        if (totalStudentsElement) {

            totalStudentsElement.textContent =
                Number(
                    data.totalStudents ?? studentsData.length
                ).toLocaleString();

        }

        displayRecentStudents();

        updateStudentChart();

    } catch (error) {

        console.error("Student Loading Error:", error);

        if (totalStudentsElement) {
            totalStudentsElement.textContent = "--";
        }

        showTableMessage(
            recentStudentsTable,
            4,
            "Unable to load students."
        );

    }

}


// ==========================================
// 8. DISPLAY RECENT STUDENTS
// ==========================================

function displayRecentStudents() {

    if (!recentStudentsTable) return;

    if (studentsData.length === 0) {

        showTableMessage(
            recentStudentsTable,
            4,
            "No students registered yet."
        );

        return;

    }

    const recentStudents = [...studentsData]
        .sort((a, b) =>
            new Date(b.createdAt || 0) -
            new Date(a.createdAt || 0)
        )
        .slice(0, 5);

    recentStudentsTable.innerHTML =
        recentStudents.map(student => {

            const name = escapeHTML(
                student.fullName || "Unknown Student"
            );

            const email = escapeHTML(
                student.email || "-"
            );

            const grade = escapeHTML(
                student.grade || "-"
            );

            const status = student.status || "Active";

            const statusClass =
                status === "Active"
                    ? "status-approved"
                    : "status-rejected";

            return `
                <tr>
                    <td><strong>${name}</strong></td>
                    <td>${email}</td>
                    <td>${grade}</td>
                    <td>
                        <span class="table-status ${statusClass}">
                            ${escapeHTML(status)}
                        </span>
                    </td>
                </tr>
            `;

        }).join("");

}


// ==========================================
// 9. LOAD CLASSES
// ==========================================

async function loadClasses() {

    try {

        const data = await fetchAPI(
            CLASS_API
        );

        classesData = data.classes || [];

        if (totalClassesElement) {

            totalClassesElement.textContent =
                classesData.length.toLocaleString();

        }

        displayUpcomingClasses();

    } catch (error) {

        console.error("Class Loading Error:", error);

        if (totalClassesElement) {
            totalClassesElement.textContent = "--";
        }

        if (upcomingClassesList) {

            upcomingClassesList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-circle"></i>
                    <p>Unable to load classes.</p>
                </div>
            `;

        }

    }

}


// ==========================================
// 10. DISPLAY UPCOMING CLASSES
// ==========================================

function displayUpcomingClasses() {

    if (!upcomingClassesList) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingClasses = classesData
        .filter(item => {

            if (!item.classDate) return false;

            const classDate = new Date(item.classDate);

            if (Number.isNaN(classDate.getTime())) {
                return false;
            }

            classDate.setHours(0, 0, 0, 0);

            return classDate >= today;

        })
        .sort((a, b) =>
            new Date(a.classDate) -
            new Date(b.classDate)
        )
        .slice(0, 5);

    if (upcomingClasses.length === 0) {

        upcomingClassesList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-check"></i>
                <p>No upcoming classes available.</p>
            </div>
        `;

        return;

    }

    upcomingClassesList.innerHTML =
        upcomingClasses.map(item => {

            const date = new Date(item.classDate);

            const day = date.getDate();

            const month = date.toLocaleString(
                "en-US",
                { month: "short" }
            ).toUpperCase();

            const grade = escapeHTML(item.grade || "-");

            const subject = escapeHTML(
                item.subject || "ICT"
            );

            const lecturer = escapeHTML(
                item.lecturer || "Not specified"
            );

            return `
                <div class="upcoming-class-item">

                    <div class="class-date-box">
                        <strong>${day}</strong>
                        <span>${month}</span>
                    </div>

                    <div class="class-info">
                        <h4>${grade} - ${subject}</h4>

                        <p>
                            <i class="fas fa-clock"></i>
                            ${escapeHTML(item.startTime || "-")}
                            &nbsp; | &nbsp;
                            <i class="fas fa-user"></i>
                            ${lecturer}
                        </p>
                    </div>

                </div>
            `;

        }).join("");

}


// ==========================================
// 11. LOAD PAYMENTS
// ==========================================

async function loadPayments() {

    try {

        const [paymentsResult, statisticsResult] =
            await Promise.all([
                fetchAPI(`${PAYMENT_API}/all`),
                fetchAPI(`${PAYMENT_API}/statistics`)
            ]);

        paymentsData = paymentsResult.payments || [];

        const statistics =
            statisticsResult.statistics || statisticsResult;

        // Calculate current month's approved income
        const now = new Date();

        const currentMonthPayments = paymentsData.filter(
            payment => {

                const paymentMonth =
                    Number(payment.paymentMonth);

                const paymentYear =
                    Number(payment.paymentYear);

                return (
                    paymentMonth === now.getMonth() + 1 &&
                    paymentYear === now.getFullYear() &&
                    getPaymentStatus(payment) === "Approved"
                );

            }
        );

        const currentMonthIncome =
            currentMonthPayments.reduce(
                (total, payment) =>
                    total + Number(payment.amount || 0),
                0
            );

        if (monthlyIncomeElement) {

            monthlyIncomeElement.textContent =
                formatCurrency(currentMonthIncome);

        }

        displayRecentPayments();

        updatePaymentChart();

    } catch (error) {

        console.error("Payment Loading Error:", error);

        if (monthlyIncomeElement) {
            monthlyIncomeElement.textContent = "--";
        }

        showTableMessage(
            recentPaymentsTable,
            3,
            "Unable to load payments."
        );

    }

}


// ==========================================
// 12. DISPLAY RECENT PAYMENTS
// ==========================================

function displayRecentPayments() {

    if (!recentPaymentsTable) return;

    if (paymentsData.length === 0) {

        showTableMessage(
            recentPaymentsTable,
            3,
            "No payment records found."
        );

        return;

    }

    const recentPayments = [...paymentsData]
        .sort((a, b) =>
            new Date(b.createdAt || b.paymentDate || 0) -
            new Date(a.createdAt || a.paymentDate || 0)
        )
        .slice(0, 5);

    recentPaymentsTable.innerHTML =
        recentPayments.map(payment => {

            const studentName = escapeHTML(
                payment.studentName ||
                payment.student?.fullName ||
                "Unknown Student"
            );

            const amount = formatCurrency(payment.amount);

            const status = getPaymentStatus(payment);

            let statusClass = "status-pending";

            if (status === "Approved") {
                statusClass = "status-approved";
            } else if (status === "Rejected") {
                statusClass = "status-rejected";
            }

            return `
                <tr>

                    <td>
                        <strong>${studentName}</strong>
                    </td>

                    <td>${amount}</td>

                    <td>
                        <span class="table-status ${statusClass}">
                            ${escapeHTML(status)}
                        </span>
                    </td>

                </tr>
            `;

        }).join("");

}


// ==========================================
// 13. UPDATE PAYMENT CHART
// ==========================================

function updatePaymentChart() {

    const canvas = document.getElementById("paymentChart");

    if (!canvas) return;

    const now = new Date();

    const labels = [];
    const monthlyTotals = [];

    // Last 6 months including current month
    for (let i = 5; i >= 0; i--) {

        const date = new Date(
            now.getFullYear(),
            now.getMonth() - i,
            1
        );

        const month = date.getMonth() + 1;
        const year = date.getFullYear();

        labels.push(
            date.toLocaleString("en-US", {
                month: "short"
            })
        );

        const total = paymentsData
            .filter(payment => {

                return (
                    Number(payment.paymentMonth) === month &&
                    Number(payment.paymentYear) === year &&
                    getPaymentStatus(payment) === "Approved"
                );

            })
            .reduce(
                (sum, payment) =>
                    sum + Number(payment.amount || 0),
                0
            );

        monthlyTotals.push(total);

    }

    if (paymentChartInstance) {
        paymentChartInstance.destroy();
    }

    paymentChartInstance = new Chart(canvas, {

        type: "bar",

        data: {

            labels,

            datasets: [{

                label: "Approved Income (Rs.)",

                data: monthlyTotals,

                backgroundColor: "#F87800",

                hoverBackgroundColor: "#1769AA",

                borderRadius: 7,

                borderSkipped: false,

                maxBarThickness: 45

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: context =>
                            "Rs. " + Number(
                                context.raw
                            ).toLocaleString()
                    }
                }

            },

            scales: {

                y: {

                    beginAtZero: true,

                    ticks: {
                        font: {
                            family: "Poppins",
                            size: 10
                        }
                    },

                    grid: {
                        color: "#EDF0F4"
                    }

                },

                x: {

                    ticks: {
                        font: {
                            family: "Poppins",
                            size: 10
                        }
                    },

                    grid: {
                        display: false
                    }

                }

            }

        }

    });

}


// ==========================================
// 14. UPDATE STUDENT CHART
// ==========================================

function updateStudentChart() {

    const canvas = document.getElementById("studentChart");

    if (!canvas) return;

    const now = new Date();

    const labels = [];
    const registrationCounts = [];

    for (let i = 5; i >= 0; i--) {

        const date = new Date(
            now.getFullYear(),
            now.getMonth() - i,
            1
        );

        const month = date.getMonth();
        const year = date.getFullYear();

        labels.push(
            date.toLocaleString("en-US", {
                month: "short"
            })
        );

        const count = studentsData.filter(student => {

            if (!student.createdAt) return false;

            const createdDate = new Date(student.createdAt);

            return (
                createdDate.getMonth() === month &&
                createdDate.getFullYear() === year
            );

        }).length;

        registrationCounts.push(count);

    }

    if (studentChartInstance) {
        studentChartInstance.destroy();
    }

    studentChartInstance = new Chart(canvas, {

        type: "doughnut",

        data: {

            labels,

            datasets: [{

                label: "Student Registrations",

                data: registrationCounts,

                backgroundColor: [
                    "#F87800",
                    "#1769AA",
                    "#159B61",
                    "#805AD5",
                    "#E9A23B",
                    "#83B8DD"
                ],

                borderWidth: 2,

                borderColor: "#FFFFFF",

                hoverOffset: 7

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            cutout: "65%",

            plugins: {

                legend: {

                    position: "bottom",

                    labels: {
                        usePointStyle: true,
                        padding: 15,
                        font: {
                            family: "Poppins",
                            size: 9
                        }
                    }

                }

            }

        }

    });

}


// ==========================================
// 15. LOAD ASSIGNMENT STATISTICS
// ==========================================

async function loadAssignmentStatistics() {

    try {

        const data = await fetchAPI(
            `${ASSIGNMENT_API}/statistics`
        );

        const statistics = data.statistics || {};

        if (totalAssignmentsElement) {

            totalAssignmentsElement.textContent =
                Number(
                    statistics.totalAssignments || 0
                ).toLocaleString();

        }

        if (totalSubmissionsElement) {

            totalSubmissionsElement.textContent =
                Number(
                    statistics.totalSubmissions || 0
                ).toLocaleString();

        }

        if (pendingSubmissionsElement) {

            pendingSubmissionsElement.textContent =
                Number(
                    statistics.pendingSubmissions || 0
                ).toLocaleString();

        }

    } catch (error) {

        console.error(
            "Assignment Statistics Error:",
            error
        );

        if (totalAssignmentsElement) {
            totalAssignmentsElement.textContent = "--";
        }

        if (totalSubmissionsElement) {
            totalSubmissionsElement.textContent = "--";
        }

        if (pendingSubmissionsElement) {
            pendingSubmissionsElement.textContent = "--";
        }

    }

}


// ==========================================
// 16. ATTENDANCE PLACEHOLDER
// ==========================================

async function loadAttendanceStatistics() {

    // Current backend has an Admin POST /save route,
    // but no Admin GET attendance statistics route.
    // Do not display invented attendance percentages.

    if (attendanceRateElement) {
        attendanceRateElement.textContent = "--";
        attendanceRateElement.title =
            "Admin attendance statistics API is not available yet.";
    }

}


// ==========================================
// 17. LOAD ALL DASHBOARD DATA
// ==========================================

async function loadDashboard() {

    if (!adminToken) return;

    if (refreshButton) {

        refreshButton.disabled = true;

        refreshButton.innerHTML = `
            <i class="fas fa-spinner fa-spin"></i>
            Loading...
        `;

    }

    try {

        await Promise.allSettled([

            loadStudents(),

            loadClasses(),

            loadPayments(),

            loadAssignmentStatistics(),

            loadAttendanceStatistics()

        ]);

    } finally {

        if (refreshButton) {

            refreshButton.disabled = false;

            refreshButton.innerHTML = `
                <i class="fas fa-sync-alt"></i>
                Refresh
            `;

        }

    }

}


// ==========================================
// 18. MOBILE SIDEBAR
// ==========================================

function openSidebar() {

    sidebar?.classList.add("show");

    sidebarOverlay?.classList.add("show");

}

function closeSidebar() {

    sidebar?.classList.remove("show");

    sidebarOverlay?.classList.remove("show");

}

if (menuToggle) {

    menuToggle.addEventListener(
        "click",
        openSidebar
    );

}

if (sidebarOverlay) {

    sidebarOverlay.addEventListener(
        "click",
        closeSidebar
    );

}


// Close sidebar when selecting a menu link
document.querySelectorAll(
    ".sidebar-menu .menu-link"
).forEach(link => {

    link.addEventListener("click", closeSidebar);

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
if (logoutButton) {

    logoutButton.addEventListener("click", handleLogout);

}

if (logoutButton) {

    logoutButton.addEventListener(
        "click",
        handleLogout
    );

}


// ==========================================
// 20. REFRESH DASHBOARD
// ==========================================

if (refreshButton) {

    refreshButton.addEventListener(
        "click",
        loadDashboard
    );

}


// ==========================================
// 21. INITIALIZE DASHBOARD
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    if (adminToken) {

        loadDashboard();

    }

});
