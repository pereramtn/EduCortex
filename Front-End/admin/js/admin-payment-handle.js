
// =============================================
// EDU CORTEX - ADMIN PAYMENT MANAGEMENT
// =============================================

const API_URL = "http://localhost:5000/api/payments";

// =============================================
// AUTHENTICATION
// =============================================

const adminToken =
    localStorage.getItem("adminToken") ||
    sessionStorage.getItem("adminToken");

if (!adminToken) {
    alert("Please login as an administrator.");
    window.location.href = "admin-login.html";
}

// =============================================
// ELEMENTS
// =============================================

const paymentTableBody = document.getElementById("paymentTableBody");

const totalPayments = document.getElementById("totalPayments");
const pendingPayments = document.getElementById("pendingPayments");
const approvedPayments = document.getElementById("approvedPayments");
const rejectedPayments = document.getElementById("rejectedPayments");

const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const gradeFilter = document.getElementById("gradeFilter");
const monthFilter = document.getElementById("monthFilter");

const recordCount = document.getElementById("recordCount");

const receiptModal = document.getElementById("receiptModal");
const receiptPreview = document.getElementById("receiptPreview");
const downloadReceipt = document.getElementById("downloadReceipt");

const decisionModal = document.getElementById("decisionModal");
const decisionTitle = document.getElementById("decisionTitle");
const decisionDescription = document.getElementById("decisionDescription");
const adminNote = document.getElementById("adminNote");
const confirmDecision = document.getElementById("confirmDecision");

const resetFilters = document.getElementById("resetFilters");
const refreshBtn = document.getElementById("refreshBtn");

const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");
const logoutBtn = document.getElementById("logoutBtn");

const closeReceiptModal = document.getElementById("closeReceiptModal");
const closeDecisionModal = document.getElementById("closeDecisionModal");
const cancelDecision = document.getElementById("cancelDecision");

// =============================================
// VARIABLES
// =============================================

let allPayments = [];

let selectedPaymentId = null;
let selectedDecision = null;

let currentReceiptUrl = null;

// =============================================
// API HEADERS
// =============================================

function getHeaders() {
    return {
        Authorization: `Bearer ${adminToken}`
    };
}

// =============================================
// ESCAPE HTML
// =============================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// =============================================
// FORMAT MONTH
// =============================================

function getMonthName(month) {

    const months = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December"
    ];

    const monthNumber = Number(month);

    if (Number.isInteger(monthNumber) &&
        monthNumber >= 1 &&
        monthNumber <= 12) {

        return months[monthNumber - 1];
    }

    // If backend already sends month name
    if (typeof month === "string" && month.trim()) {
        return month;
    }

    return "Unknown";
}

// =============================================
// FORMAT DATE
// =============================================

function formatDate(date) {

    if (!date) {
        return "-";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "-";
    }

    return parsedDate.toLocaleDateString("en-GB");
}

// =============================================
// FORMAT AMOUNT
// =============================================

function formatAmount(amount) {

    const value = Number(amount);

    if (!Number.isFinite(value)) {
        return "0";
    }

    return value.toLocaleString("en-LK");
}

// =============================================
// NORMALIZE STATUS
// =============================================

function normalizeStatus(status) {

    const value = String(status || "Pending").trim();

    const allowedStatuses = [
        "Pending",
        "Approved",
        "Rejected"
    ];

    return allowedStatuses.find(
        item => item.toLowerCase() === value.toLowerCase()
    ) || "Pending";
}

// =============================================
// LOAD ALL PAYMENTS
// =============================================

async function loadPayments() {

    if (!paymentTableBody) {
        console.error("Payment table body not found.");
        return;
    }

    paymentTableBody.innerHTML = `
        <tr>
            <td colspan="9" class="loading-cell">
                <i class="fas fa-spinner fa-spin"></i>
                Loading payment records...
            </td>
        </tr>
    `;

    if (refreshBtn) {
        refreshBtn.disabled = true;
    }

    try {

        const response = await fetch(`${API_URL}/all`, {
            method: "GET",
            headers: getHeaders()
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to load payments."
            );
        }

        allPayments = Array.isArray(data.payments)
            ? data.payments
            : [];

        updateStatistics();

        applyFilters();

    } catch (error) {

        console.error("Payment Loading Error:", error);

        paymentTableBody.innerHTML = `
            <tr>
                <td colspan="9" class="empty-cell">
                    <i class="fas fa-exclamation-circle"></i>
                    ${escapeHTML(error.message)}
                </td>
            </tr>
        `;

        if (recordCount) {
            recordCount.textContent =
                "Unable to load payment records.";
        }

    } finally {

        if (refreshBtn) {
            refreshBtn.disabled = false;
        }
    }
}

// =============================================
// UPDATE STATISTICS
// =============================================

async function updateStatistics() {

    try {

        const response = await fetch(
            `${API_URL}/statistics`,
            {
                method: "GET",
                headers: getHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Statistics unavailable."
            );
        }

        const stats = data.statistics || {};

        totalPayments.textContent =
            stats.totalPayments ?? allPayments.length;

        pendingPayments.textContent =
            stats.pending ?? 0;

        approvedPayments.textContent =
            stats.approved ?? 0;

        rejectedPayments.textContent =
            stats.rejected ?? 0;

    } catch (error) {

        console.error("Statistics Error:", error);

        // Fallback: calculate from loaded records

        totalPayments.textContent = allPayments.length;

        pendingPayments.textContent =
            allPayments.filter(payment =>
                normalizeStatus(payment.paymentStatus) === "Pending"
            ).length;

        approvedPayments.textContent =
            allPayments.filter(payment =>
                normalizeStatus(payment.paymentStatus) === "Approved"
            ).length;

        rejectedPayments.textContent =
            allPayments.filter(payment =>
                normalizeStatus(payment.paymentStatus) === "Rejected"
            ).length;
    }
}

/// =============================================
// FILTER PAYMENTS
// =============================================

function applyFilters() {

    const searchValue =
        (searchInput?.value || "").trim().toLowerCase();

    const selectedStatus = statusFilter?.value || "";
    const selectedGrade = gradeFilter?.value || "";
    const selectedMonth = monthFilter?.value || "";

    const filteredPayments = allPayments.filter(payment => {

        const studentName = String(
            payment.studentName ||
            payment.student?.fullName ||
            ""
        ).toLowerCase();

        const studentEmail = String(
            payment.studentEmail ||
            payment.student?.email ||
            ""
        ).toLowerCase();

        const matchesSearch =
            studentName.includes(searchValue) ||
            studentEmail.includes(searchValue);

        const matchesStatus =
            !selectedStatus ||
            normalizeStatus(payment.paymentStatus) === selectedStatus;

        const matchesGrade =
            !selectedGrade ||
            String(
                payment.grade ||
                payment.student?.grade ||
                ""
            ) === selectedGrade;

        const matchesMonth =
            !selectedMonth ||
            String(payment.paymentMonth) === selectedMonth;

        return (
            matchesSearch &&
            matchesStatus &&
            matchesGrade &&
            matchesMonth
        );
    });

    renderPayments(filteredPayments);
}

// =============================================
// RENDER PAYMENT TABLE
// =============================================

function renderPayments(payments) {

    paymentTableBody.innerHTML = "";

    if (!payments.length) {

        paymentTableBody.innerHTML = `
            <tr>
                <td colspan="9" class="empty-cell">
                    <i class="fas fa-folder-open"></i>
                    No payment records found.
                </td>
            </tr>
        `;

        recordCount.textContent = "0 records found";

        return;
    }

    payments.forEach(payment => {

        const row = document.createElement("tr");

        const status = normalizeStatus(payment.paymentStatus);

        const statusClass = status.toLowerCase();

        const paymentId = escapeHTML(payment._id);

        const hasReceipt = Boolean(payment.receiptFile);

        // Get student details from payment or populated student object

        const studentName = escapeHTML(
            payment.studentName ||
            payment.student?.fullName ||
            "Unknown Student"
        );

        const studentEmail = escapeHTML(
            payment.studentEmail ||
            payment.student?.email ||
            "-"
        );

        const grade = escapeHTML(payment.grade || "-");

        const paymentMonth = escapeHTML(
            getMonthName(payment.paymentMonth)
        );

        const paymentYear = escapeHTML(
            payment.paymentYear || ""
        );

        const amount = formatAmount(payment.amount);

        const paymentMethod = escapeHTML(
            payment.paymentMethod || "-"
        );

        const paymentDate = formatDate(payment.paymentDate);

        // -------------------------------------
        // TABLE ROW
        // -------------------------------------

        row.innerHTML = `
            <td>
                <div class="student-name">
                    ${studentName}
                </div>

                <div class="student-email">
                    ${studentEmail}
                </div>
            </td>

            <td>
                ${grade}
            </td>

            <td>
                ${paymentMonth} ${paymentYear}
            </td>

            <td>
                <strong>Rs. ${amount}</strong>
            </td>

            <td>
                ${paymentMethod}
            </td>

            <td>
                ${paymentDate}
            </td>

            <td>
                ${hasReceipt
                ? `
                            <button
                                type="button"
                                class="receipt-btn view-receipt-btn"
                                data-id="${paymentId}">
                                <i class="fas fa-eye"></i>
                                View
                            </button>
                        `
                : "-"
            }
            </td>

            <td>
                <span class="status ${statusClass}">
                    ${escapeHTML(status)}
                </span>
            </td>

            <td>
                <div class="action-group">

                    ${status === "Pending"
                ? `
                                <button
                                    type="button"
                                    class="action-btn approve-btn"
                                    data-id="${paymentId}"
                                    data-decision="Approved"
                                    title="Approve Payment">

                                    <i class="fas fa-check"></i>
                                </button>

                                <button
                                    type="button"
                                    class="action-btn reject-btn"
                                    data-id="${paymentId}"
                                    data-decision="Rejected"
                                    title="Reject Payment">

                                    <i class="fas fa-times"></i>
                                </button>
                            `
                : `
                                <span class="completed-text">
                                    ${status === "Approved"
                    ? "Completed"
                    : "Rejected"
                }
                                </span>
                            `
            }

                </div>
            </td>
        `;

        paymentTableBody.appendChild(row);
    });

    recordCount.textContent =
        `${payments.length} payment record(s) found`;
}

// =============================================
// VIEW PAYMENT RECEIPT
// =============================================

async function viewReceipt(paymentId) {

    receiptPreview.innerHTML = `
        <div class="receipt-loading">
            <i class="fas fa-spinner fa-spin"></i>
            Loading receipt...
        </div>
    `;

    receiptModal.classList.add("show");

    try {

        const response = await fetch(
            `${API_URL}/receipt/${encodeURIComponent(paymentId)}`,
            {
                method: "GET",
                headers: getHeaders()
            }
        );

        if (!response.ok) {

            let message = "Unable to open payment receipt.";

            try {
                const errorData = await response.json();
                message = errorData.message || message;
            } catch {
                // Response was not JSON
            }

            throw new Error(message);
        }

        const blob = await response.blob();

        // Remove previous receipt URL

        if (currentReceiptUrl) {
            URL.revokeObjectURL(currentReceiptUrl);
        }

        currentReceiptUrl = URL.createObjectURL(blob);

        const contentType =
            response.headers.get("content-type") || blob.type || "";

        // IMAGE RECEIPT

        if (contentType.includes("image/")) {

            receiptPreview.innerHTML = `
                <img
                    src="${currentReceiptUrl}"
                    alt="Payment Receipt">
            `;

        }

        // PDF RECEIPT

        else if (contentType.includes("pdf")) {

            receiptPreview.innerHTML = `
                <iframe
                    src="${currentReceiptUrl}"
                    title="Payment Receipt PDF">
                </iframe>
            `;

        }

        // OTHER FILE TYPES

        else {

            receiptPreview.textContent =
                "This receipt format cannot be previewed. Please download it.";
        }

        // DOWNLOAD BUTTON

        downloadReceipt.href = currentReceiptUrl;

        downloadReceipt.download =
            `payment-receipt-${paymentId}`;

    } catch (error) {

        console.error("Receipt Error:", error);

        receiptPreview.textContent = error.message;
    }
}

// =============================================
// CLOSE RECEIPT MODAL
// =============================================

function closeReceipt() {

    receiptModal.classList.remove("show");

    if (currentReceiptUrl) {

        URL.revokeObjectURL(currentReceiptUrl);

        currentReceiptUrl = null;
    }

    receiptPreview.innerHTML = "";

    downloadReceipt.removeAttribute("href");
}

// =============================================
// OPEN APPROVE / REJECT MODAL
// =============================================

function openDecisionModal(paymentId, decision) {

    const payment = allPayments.find(
        item => String(item._id) === String(paymentId)
    );

    if (!payment) {

        alert("Payment record not found.");

        return;
    }

    selectedPaymentId = paymentId;

    selectedDecision = decision;

    decisionTitle.textContent =
        decision === "Approved"
            ? "Approve Payment"
            : "Reject Payment";

    decisionDescription.textContent =
        `Are you sure you want to ${decision.toLowerCase()} the Rs. ${formatAmount(payment.amount)} payment from ${payment.studentName || "this student"}?`;

    adminNote.value = "";

    confirmDecision.textContent =
        decision === "Approved"
            ? "Approve Payment"
            : "Reject Payment";

    confirmDecision.classList.toggle(
        "reject-confirm",
        decision === "Rejected"
    );

    decisionModal.classList.add("show");
}

// =============================================
// UPDATE PAYMENT STATUS
// =============================================

async function updatePaymentStatus() {

    if (!selectedPaymentId || !selectedDecision) {
        return;
    }

    confirmDecision.disabled = true;

    confirmDecision.textContent = "Processing...";

    try {

        const response = await fetch(
            `${API_URL}/${encodeURIComponent(selectedPaymentId)}/status`,
            {
                method: "PUT",

                headers: {
                    ...getHeaders(),
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    paymentStatus: selectedDecision,
                    adminNote: adminNote.value.trim()
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message || "Payment update failed."
            );
        }

        alert(
            data.message ||
            `Payment ${selectedDecision.toLowerCase()} successfully!`
        );

        decisionModal.classList.remove("show");

        selectedPaymentId = null;

        selectedDecision = null;

        // Reload payment data

        await loadPayments();

    } catch (error) {

        console.error("Payment Update Error:", error);

        alert(error.message);

    } finally {

        confirmDecision.disabled = false;

        confirmDecision.textContent = "Confirm";
    }
}

// =============================================
// TABLE BUTTON EVENTS
// =============================================

paymentTableBody.addEventListener("click", event => {

    const receiptButton =
        event.target.closest(".view-receipt-btn");

    const decisionButton =
        event.target.closest("[data-decision]");

    // View Receipt

    if (receiptButton) {

        const paymentId = receiptButton.dataset.id;

        viewReceipt(paymentId);

        return;
    }

    // Approve / Reject

    if (decisionButton) {

        const paymentId = decisionButton.dataset.id;

        const decision = decisionButton.dataset.decision;

        openDecisionModal(paymentId, decision);
    }
});

// =============================================
// FILTER EVENTS
// =============================================

searchInput.addEventListener("input", applyFilters);

statusFilter.addEventListener("change", applyFilters);

gradeFilter.addEventListener("change", applyFilters);

monthFilter.addEventListener("change", applyFilters);

// =============================================
// RESET FILTERS
// =============================================

resetFilters.addEventListener("click", () => {

    searchInput.value = "";

    statusFilter.value = "";

    gradeFilter.value = "";

    monthFilter.value = "";

    applyFilters();
});

// =============================================
// REFRESH PAYMENTS
// =============================================

refreshBtn.addEventListener("click", loadPayments);

// =============================================
// RECEIPT MODAL EVENTS
// =============================================

closeReceiptModal.addEventListener("click", closeReceipt);

// =============================================
// DECISION MODAL EVENTS
// =============================================

function closeDecision() {

    decisionModal.classList.remove("show");

    selectedPaymentId = null;

    selectedDecision = null;
}

closeDecisionModal.addEventListener("click", closeDecision);

cancelDecision.addEventListener("click", closeDecision);

confirmDecision.addEventListener("click", updatePaymentStatus);

// =============================================
// CLOSE MODALS WHEN CLICKING OUTSIDE
// =============================================

[receiptModal, decisionModal].forEach(modal => {

    modal.addEventListener("click", event => {

        if (event.target === modal) {

            if (modal === receiptModal) {
                closeReceipt();
            } else {
                closeDecision();
            }
        }
    });
});

// =============================================
// ESC KEY - CLOSE MODALS
// =============================================

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

        if (receiptModal.classList.contains("show")) {
            closeReceipt();
        }

        if (decisionModal.classList.contains("show")) {
            closeDecision();
        }
    }
});

// =============================================
// MOBILE SIDEBAR
// =============================================

menuToggle.addEventListener("click", () => {

    sidebar.classList.toggle("show");

    sidebarOverlay.classList.toggle("show");
});

sidebarOverlay.addEventListener("click", () => {

    sidebar.classList.remove("show");

    sidebarOverlay.classList.remove("show");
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
// INITIALIZE PAGE
// =============================================

if (adminToken) {

    loadPayments();

}
