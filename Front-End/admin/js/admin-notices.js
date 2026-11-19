
// =============================================
// EDU CORTEX - ADMIN NOTICE MANAGEMENT
// =============================================

// Backend API URL
const API_URL = "http://localhost:5000/api/notices";

// Admin token
const adminToken =
    localStorage.getItem("adminToken") ||
    sessionStorage.getItem("adminToken");


// =============================================
// DOM ELEMENTS
// =============================================

const noticeForm = document.getElementById("noticeForm");

const noticeIdInput = document.getElementById("noticeId");
const noticeTitleInput = document.getElementById("noticeTitle");
const noticeDescriptionInput = document.getElementById("noticeDescription");
const noticeCategoryInput = document.getElementById("noticeCategory");
const targetGradeInput = document.getElementById("targetGrade");
const noticeStatusInput = document.getElementById("noticeStatus");

const noticeTableBody = document.getElementById("noticeTableBody");

const totalNoticesElement = document.getElementById("totalNotices");
const activeNoticesElement = document.getElementById("activeNotices");
const inactiveNoticesElement = document.getElementById("inactiveNotices");

const formHeading = document.getElementById("formHeading");
const submitNoticeBtn = document.getElementById("submitNoticeBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

const noticeSearchInput = document.getElementById("noticeSearch");
const statusFilterInput = document.getElementById("statusFilter");

const emptyNoticeMessage = document.getElementById("emptyNoticeMessage");


// Store notices
let allNotices = [];


// =============================================
// CHECK ADMIN LOGIN
// =============================================

if (!adminToken) {

    Swal.fire({
        icon: "warning",
        title: "Login Required",
        text: "Please login as an administrator."
    }).then(() => {
        window.location.href = "admin-login.html";
    });

}


// =============================================
// AUTHENTICATED API REQUEST
// =============================================

async function noticeAPI(endpoint, options = {}) {

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,

        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${adminToken}`,
            ...options.headers
        }
    });

    const data = await response.json();

    if (response.status === 401 || response.status === 403) {

        Swal.fire({
            icon: "error",
            title: "Session Expired",
            text: "Please login again."
        }).then(() => {
            localStorage.removeItem("adminToken");
            sessionStorage.removeItem("adminToken");

            window.location.href = "admin-login.html";
        });

        throw new Error("Admin authentication failed.");
    }

    if (!response.ok || !data.success) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
}


// =============================================
// LOAD ALL NOTICES
// =============================================

async function loadNotices() {

    noticeTableBody.innerHTML = `
        <tr>
            <td colspan="6" class="loading-message">
                <i class="fas fa-spinner fa-spin"></i>
                Loading notices...
            </td>
        </tr>
    `;

    try {

        const data = await noticeAPI("/admin");

        allNotices = data.notices || [];

        updateStatistics();

        displayNotices();

    } catch (error) {

        console.error("Load Notices Error:", error);

        noticeTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="loading-message">
                    Unable to load notices.
                </td>
            </tr>
        `;

        Swal.fire({
            icon: "error",
            title: "Loading Failed",
            text: error.message
        });

    }
}


// =============================================
// UPDATE STATISTICS
// =============================================

function updateStatistics() {

    const total = allNotices.length;

    const active = allNotices.filter(
        notice => notice.isActive === true
    ).length;

    const inactive = total - active;

    totalNoticesElement.textContent = total;
    activeNoticesElement.textContent = active;
    inactiveNoticesElement.textContent = inactive;

}


// =============================================
// ESCAPE HTML
// Prevent HTML injection when rendering notices
// =============================================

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


// =============================================
// FORMAT DATE
// =============================================

function formatNoticeDate(dateValue) {

    if (!dateValue) {
        return "N/A";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "N/A";
    }

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

}


// =============================================
// DISPLAY NOTICES
// =============================================

function displayNotices() {

    const searchText = noticeSearchInput.value
        .trim()
        .toLowerCase();

    const statusFilter = statusFilterInput.value;

    let filteredNotices = allNotices.filter(notice => {

        const title = String(notice.title || "").toLowerCase();
        const description = String(notice.description || "").toLowerCase();
        const category = String(notice.category || "").toLowerCase();

        const matchesSearch =
            title.includes(searchText) ||
            description.includes(searchText) ||
            category.includes(searchText);

        let matchesStatus = true;

        if (statusFilter === "active") {
            matchesStatus = notice.isActive === true;
        }

        if (statusFilter === "inactive") {
            matchesStatus = notice.isActive === false;
        }

        return matchesSearch && matchesStatus;

    });


    // Empty message
    if (filteredNotices.length === 0) {

        noticeTableBody.innerHTML = "";

        emptyNoticeMessage.hidden = false;

        return;
    }

    emptyNoticeMessage.hidden = true;


    // Render notice rows
    noticeTableBody.innerHTML = filteredNotices.map(notice => {

        const statusClass = notice.isActive
            ? "active"
            : "inactive";

        const statusText = notice.isActive
            ? "Active"
            : "Inactive";

        return `
            <tr>

                <td class="notice-title-cell">
                    <strong>${escapeHTML(notice.title)}</strong>

                    <p>
                        ${escapeHTML(notice.description)}
                    </p>
                </td>

                <td>
                    <span class="category-badge">
                        ${escapeHTML(notice.category)}
                    </span>
                </td>

                <td>
                    <span class="grade-badge">
                        ${escapeHTML(notice.targetGrade)}
                    </span>
                </td>

                <td>
                    ${formatNoticeDate(notice.createdAt)}
                </td>

                <td>
                    <span class="status-badge ${statusClass}">
                        ${statusText}
                    </span>
                </td>

                <td>
                    <div class="action-buttons">

                        <button
                            type="button"
                            class="action-btn edit-btn"
                            data-action="edit"
                            data-id="${escapeHTML(notice._id)}"
                            title="Edit Notice"
                        >
                            <i class="fas fa-edit"></i>
                        </button>

                        <button
                            type="button"
                            class="action-btn delete-btn"
                            data-action="delete"
                            data-id="${escapeHTML(notice._id)}"
                            title="Delete Notice"
                        >
                            <i class="fas fa-trash"></i>
                        </button>

                    </div>
                </td>

            </tr>
        `;

    }).join("");

}


// =============================================
// CREATE / UPDATE NOTICE
// =============================================

noticeForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    if (!adminToken) {
        return;
    }

    const noticeId = noticeIdInput.value;

    const noticeData = {

        title: noticeTitleInput.value.trim(),

        description: noticeDescriptionInput.value.trim(),

        category: noticeCategoryInput.value,

        targetGrade: targetGradeInput.value,

        isActive: noticeStatusInput.value === "true"

    };


    if (!noticeData.title || !noticeData.description) {

        Swal.fire({
            icon: "warning",
            title: "Required Fields",
            text: "Please enter notice title and description."
        });

        return;
    }


    const originalButtonHTML = submitNoticeBtn.innerHTML;

    submitNoticeBtn.disabled = true;

    submitNoticeBtn.innerHTML = `
        <i class="fas fa-spinner fa-spin"></i>
        Please Wait...
    `;


    try {

        let result;

        if (noticeId) {

            // UPDATE NOTICE
            result = await noticeAPI(`/admin/${encodeURIComponent(noticeId)}`, {

                method: "PUT",

                body: JSON.stringify(noticeData)

            });

        } else {

            // CREATE NOTICE
            result = await noticeAPI("/admin", {

                method: "POST",

                body: JSON.stringify(noticeData)

            });

        }


        await Swal.fire({
            icon: "success",
            title: "Success!",
            text: result.message,
            confirmButtonColor: "#F87800"
        });


        resetNoticeForm();

        await loadNotices();


    } catch (error) {

        console.error("Save Notice Error:", error);

        Swal.fire({
            icon: "error",
            title: "Operation Failed",
            text: error.message
        });

    } finally {

        submitNoticeBtn.disabled = false;

        submitNoticeBtn.innerHTML = originalButtonHTML;

    }

});


// =============================================
// EDIT NOTICE
// =============================================

function editNotice(noticeId) {

    const notice = allNotices.find(
        item => String(item._id) === String(noticeId)
    );

    if (!notice) {

        Swal.fire({
            icon: "error",
            title: "Notice Not Found",
            text: "Unable to find this notice."
        });

        return;
    }


    // Fill form
    noticeIdInput.value = notice._id;

    noticeTitleInput.value = notice.title || "";

    noticeDescriptionInput.value = notice.description || "";

    noticeCategoryInput.value = notice.category || "General Notice";

    targetGradeInput.value = notice.targetGrade || "All";

    noticeStatusInput.value = notice.isActive ? "true" : "false";


    // Change form heading
    formHeading.textContent = "Edit Notice";

    submitNoticeBtn.innerHTML = `
        <i class="fas fa-save"></i>
        Update Notice
    `;

    cancelEditBtn.hidden = false;


    // Scroll to form
    noticeForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}


// =============================================
// DELETE NOTICE
// =============================================

async function deleteNotice(noticeId) {

    const confirmation = await Swal.fire({

        title: "Delete Notice?",

        text: "Are you sure you want to delete this notice?",

        icon: "warning",

        showCancelButton: true,

        confirmButtonColor: "#E44848",

        cancelButtonColor: "#7A8494",

        confirmButtonText: "Yes, Delete",

        cancelButtonText: "Cancel"

    });


    if (!confirmation.isConfirmed) {
        return;
    }


    try {

        const result = await noticeAPI(
            `/admin/${encodeURIComponent(noticeId)}`,
            {
                method: "DELETE"
            }
        );


        await Swal.fire({
            icon: "success",
            title: "Deleted!",
            text: result.message,
            confirmButtonColor: "#F87800"
        });


        // If currently editing the deleted notice
        if (noticeIdInput.value === noticeId) {
            resetNoticeForm();
        }


        await loadNotices();


    } catch (error) {

        console.error("Delete Notice Error:", error);

        Swal.fire({
            icon: "error",
            title: "Delete Failed",
            text: error.message
        });

    }

}


// =============================================
// TABLE ACTION EVENTS
// =============================================

noticeTableBody.addEventListener("click", function (event) {

    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const action = button.dataset.action;
    const noticeId = button.dataset.id;

    if (action === "edit") {
        editNotice(noticeId);
    }

    if (action === "delete") {
        deleteNotice(noticeId);
    }

});


// =============================================
// RESET NOTICE FORM
// =============================================

function resetNoticeForm() {

    noticeForm.reset();

    noticeIdInput.value = "";

    noticeCategoryInput.value = "General Notice";

    targetGradeInput.value = "All";

    noticeStatusInput.value = "true";

    formHeading.textContent = "Create New Notice";

    submitNoticeBtn.innerHTML = `
        <i class="fas fa-paper-plane"></i>
        Publish Notice
    `;

    cancelEditBtn.hidden = true;

}


// =============================================
// CANCEL EDIT
// =============================================

cancelEditBtn.addEventListener("click", function () {

    resetNoticeForm();

});


// =============================================
// SEARCH NOTICES
// =============================================

noticeSearchInput.addEventListener("input", function () {

    displayNotices();

});


// =============================================
// FILTER NOTICES
// =============================================

statusFilterInput.addEventListener("change", function () {

    displayNotices();

});


// =============================================
// REFRESH NOTICES
// =============================================

document.getElementById("refreshNoticesBtn")
    .addEventListener("click", function () {

        loadNotices();

    });


// =============================================
// MOBILE SIDEBAR
// =============================================

const menuToggle = document.getElementById("menuToggle");

const sidebar = document.getElementById("sidebar");

menuToggle.addEventListener("click", function () {

    sidebar.classList.toggle("show");

});


// Close sidebar when clicking outside on mobile
document.addEventListener("click", function (event) {

    if (
        window.innerWidth <= 768 &&
        sidebar.classList.contains("show") &&
        !sidebar.contains(event.target) &&
        !menuToggle.contains(event.target)
    ) {

        sidebar.classList.remove("show");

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

const logoutButton = document.getElementById("logoutBtn");

if (logoutButton) {
    logoutButton.addEventListener("click", handleLogout);
}

// =============================================
// INITIALIZE NOTICE MANAGEMENT
// =============================================

document.addEventListener("DOMContentLoaded", function () {

    if (adminToken) {
        loadNotices();
    }

});
