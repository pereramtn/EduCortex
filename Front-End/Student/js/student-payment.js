
// =============================================
// EDU CORTEX - STUDENT PAYMENT MANAGEMENT
// =============================================

const API_URL = "http://localhost:5000/api/payments";
const MONTHLY_FEE = 3000;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// =============================================
// AUTHENTICATION
// =============================================

const studentToken =
    localStorage.getItem("studentToken") ||
    sessionStorage.getItem("studentToken");

if (!studentToken) {

    Swal.fire({
        icon: "warning",
        title: "Login Required",
        text: "Please login to access your payment details.",
        confirmButtonColor: "#1769AA"
    }).then(() => {
        window.location.href = "login.html";
    });

}

// =============================================
// HTML ELEMENTS
// =============================================

const studentNameElement = document.getElementById("studentName");

const totalFeeElement = document.getElementById("totalFee");
const paidAmountElement = document.getElementById("paidAmount");
const remainingAmountElement = document.getElementById("remainingAmount");

const paymentPercentageElement =
    document.getElementById("paymentPercentage");

const progressFillElement =
    document.getElementById("progressFill");

const progressBarElement =
    document.getElementById("progressBar");

const balanceTextElement =
    document.getElementById("balanceText");

const currentPaymentMessage =
    document.getElementById("currentPaymentMessage");

const paymentTableBody =
    document.getElementById("paymentTableBody");

const payNowButton =
    document.getElementById("payNowBtn");

const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");

const logoutButton = document.getElementById("logoutBtn");

// =============================================
// VARIABLES
// =============================================

let paymentRecords = [];

const currentMonth = new Date().getMonth() + 1;
const currentYear = new Date().getFullYear();

// =============================================
// API HEADERS
// =============================================

function getHeaders() {

    return {
        Authorization: `Bearer ${studentToken}`
    };
}

// =============================================
// SAFE HTML
// =============================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// =============================================
// FORMAT CURRENCY
// =============================================

function formatCurrency(amount) {

    const value = Number(amount || 0);

    return "Rs. " + value.toLocaleString("en-LK");
}

// =============================================
// FORMAT DATE
// =============================================

function formatDate(dateValue) {

    if (!dateValue) {
        return "-";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "-";
    }

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

// =============================================
// MONTH NAME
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

    if (
        Number.isInteger(monthNumber) &&
        monthNumber >= 1 &&
        monthNumber <= 12
    ) {
        return months[monthNumber - 1];
    }

    return String(month || "Unknown");
}

// =============================================
// NORMALIZE PAYMENT STATUS
// =============================================

function getPaymentStatus(status) {

    const value = String(status || "Pending").toLowerCase();

    if (value === "approved") {
        return "Approved";
    }

    if (value === "rejected") {
        return "Rejected";
    }

    return "Pending";
}

// =============================================
// GET PAYMENT FOR SELECTED MONTH
// =============================================

function getCurrentMonthPayment() {

    // Newest payment first
    const sortedPayments = [...paymentRecords].sort(
        (a, b) => {
            const dateA = new Date(
                a.createdAt || a.paymentDate || 0
            ).getTime();

            const dateB = new Date(
                b.createdAt || b.paymentDate || 0
            ).getTime();

            return dateB - dateA;
        }
    );

    return sortedPayments.find(payment => {

        return (
            Number(payment.paymentMonth) === currentMonth &&
            Number(payment.paymentYear) === currentYear
        );

    }) || null;
}

// =============================================
// LOAD STUDENT PAYMENT RECORDS
// =============================================

async function loadPayments() {

    paymentTableBody.innerHTML = `
        <tr>
            <td colspan="6" class="loading-message">
                <i class="fas fa-spinner fa-spin"></i>
                Loading payment history...
            </td>
        </tr>
    `;

    try {

        const response = await fetch(
            `${API_URL}/my-payments`,
            {
                method: "GET",
                headers: getHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message || "Unable to load payment history."
            );
        }

        paymentRecords = Array.isArray(data.payments)
            ? data.payments
            : [];

        // Student name from payment records or login storage
        const studentName =
            paymentRecords[0]?.studentName ||
            localStorage.getItem("studentName") ||
            sessionStorage.getItem("studentName") ||
            "Student";

        studentNameElement.textContent = studentName;

        updatePaymentSummary();

        displayPaymentHistory();

    } catch (error) {

        console.error("Student Payment Loading Error:", error);

        paymentTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-payment">
                    ${escapeHTML(error.message)}
                </td>
            </tr>
        `;

        Swal.fire({
            icon: "error",
            title: "Unable to Load Payments",
            text: error.message,
            confirmButtonColor: "#1769AA"
        });
    }
}

// =============================================
// CALCULATE APPROVED PAYMENTS
// =============================================

function getTotalPaid() {

    return paymentRecords

        .filter(payment =>
            getPaymentStatus(payment.paymentStatus) === "Approved"
        )

        .reduce((total, payment) => {

            return total + Number(payment.amount || 0);

        }, 0);
}

// =============================================
// CALCULATE CURRENT MONTH BALANCE
// =============================================

function getRemainingBalance() {

    const currentPayment = getCurrentMonthPayment();

    if (
        currentPayment &&
        getPaymentStatus(currentPayment.paymentStatus) === "Approved"
    ) {
        return 0;
    }

    return MONTHLY_FEE;
}

// =============================================
// UPDATE PAYMENT SUMMARY
// =============================================

function updatePaymentSummary() {

    const totalPaid = getTotalPaid();

    const remainingBalance = getRemainingBalance();

    const currentPayment = getCurrentMonthPayment();

    const currentStatus = currentPayment
        ? getPaymentStatus(currentPayment.paymentStatus)
        : null;

    const isApproved = currentStatus === "Approved";

    const percentage = isApproved ? 100 : 0;

    // Monthly Course Fee
    totalFeeElement.textContent =
        formatCurrency(MONTHLY_FEE);

    // Total Approved Payments
    paidAmountElement.textContent =
        formatCurrency(totalPaid);

    // Current Month Remaining Balance
    remainingAmountElement.textContent =
        formatCurrency(remainingBalance);

    balanceTextElement.textContent =
        formatCurrency(remainingBalance);

    // Payment Progress
    paymentPercentageElement.textContent =
        percentage + "%";

    progressFillElement.style.width =
        percentage + "%";

    progressBarElement.setAttribute(
        "aria-valuenow",
        percentage
    );

    // Current Month Message
if (currentPaymentMessage) {

    if (currentStatus === "Approved") {

        currentPaymentMessage.textContent =
            "Your payment for this month has been approved.";

    } else if (currentStatus === "Pending") {

        currentPaymentMessage.textContent =
            "Your payment slip is waiting for administrator approval.";

    } else if (currentStatus === "Rejected") {

        currentPaymentMessage.textContent =
            "Your previous payment was rejected. Please upload a new slip.";

    } else {

        currentPaymentMessage.textContent =
            "No payment submitted for this month.";
    }
}

    // Pay Button
    if (currentStatus === "Approved") {

        payNowButton.disabled = true;

        payNowButton.innerHTML = `
            <i class="fas fa-check-circle"></i>
            Month Paid
        `;

    } else if (currentStatus === "Pending") {

        payNowButton.disabled = true;

        payNowButton.innerHTML = `
            <i class="fas fa-clock"></i>
            Awaiting Approval
        `;

    } else {

        payNowButton.disabled = false;

        payNowButton.innerHTML = `
            <i class="fas fa-upload"></i>
            Upload Payment Slip
        `;
    }
}

// =============================================
// DISPLAY PAYMENT HISTORY
// =============================================

function displayPaymentHistory() {

    paymentTableBody.innerHTML = "";

    if (paymentRecords.length === 0) {

        paymentTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-payment">
                    <i class="fas fa-receipt"></i>
                    No payment records available.
                </td>
            </tr>
        `;

        return;
    }

    // Latest payment first
    const sortedPayments = [...paymentRecords].sort(
        (a, b) => {

            const dateA = new Date(
                a.createdAt || a.paymentDate || 0
            ).getTime();

            const dateB = new Date(
                b.createdAt || b.paymentDate || 0
            ).getTime();

            return dateB - dateA;
        }
    );

    sortedPayments.forEach(payment => {

        const row = document.createElement("tr");

        const status = getPaymentStatus(payment.paymentStatus);

        const statusClass = status.toLowerCase();

        const paymentId = String(payment._id || "");

        const paymentDescription =
            `${getMonthName(payment.paymentMonth)} ${payment.paymentYear || ""} Course Fee`;

        row.innerHTML = `
            <td>
                ${escapeHTML(paymentId.slice(-8) || "-")}
            </td>

            <td>
                ${escapeHTML(
                    formatDate(payment.paymentDate || payment.createdAt)
                )}
            </td>

            <td>
                ${escapeHTML(paymentDescription)}
            </td>

            <td>
                <strong>
                    ${escapeHTML(formatCurrency(payment.amount))}
                </strong>
            </td>

            <td>
                ${escapeHTML(payment.paymentMethod || "Bank Transfer")}
            </td>

            <td>
                <span class="payment-status ${statusClass}">
                    ${escapeHTML(status)}
                </span>
            </td>
        `;

        paymentTableBody.appendChild(row);
    });
}

// =============================================
// CREATE PAYMENT UPLOAD MODAL
// =============================================

function createPaymentModal() {

    if (document.getElementById("paymentUploadModal")) {
        return;
    }

    const modal = document.createElement("div");

    modal.id = "paymentUploadModal";

    modal.className = "payment-upload-modal";

    modal.innerHTML = `
        <div class="payment-upload-content">

            <div class="upload-modal-header">

                <div>
                    <h2>Upload Payment Slip</h2>
                    <p>Submit your bank transfer details.</p>
                </div>

                <button
                    type="button"
                    class="upload-close-btn"
                    id="closeUploadModal"
                    aria-label="Close">

                    <i class="fas fa-times"></i>

                </button>

            </div>

            <form id="paymentUploadForm">

                <div class="upload-fee-box">

                    <span>Monthly Course Fee</span>

                    <strong>${formatCurrency(MONTHLY_FEE)}</strong>

                </div>

                <div class="upload-form-group">

                    <label for="paymentMonth">
                        Payment Month *
                    </label>

                    <select id="paymentMonth" required>

                        ${Array.from({ length: 12 }, (_, index) => {

                            const month = index + 1;

                            return `
                                <option
                                    value="${month}"
                                    ${month === currentMonth ? "selected" : ""}>

                                    ${getMonthName(month)}

                                </option>
                            `;

                        }).join("")}

                    </select>

                </div>

                <div class="upload-form-group">

                    <label for="paymentYear">
                        Payment Year *
                    </label>

                    <select id="paymentYear" required>

                        ${[currentYear - 1, currentYear, currentYear + 1]
                            .map(year => `
                                <option
                                    value="${year}"
                                    ${year === currentYear ? "selected" : ""}>

                                    ${year}

                                </option>
                            `).join("")}

                    </select>

                </div>

                <div class="upload-form-group">

                    <label for="transactionId">
                        Bank Transaction ID *
                    </label>

                    <input
                        type="text"
                        id="transactionId"
                        placeholder="Enter your bank transaction ID"
                        maxlength="100"
                        required>

                </div>

                <div class="upload-form-group">

                    <label for="receiptFile">
                        Payment Receipt *
                    </label>

                    <input
                        type="file"
                        id="receiptFile"
                        accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                        required>

                    <small>
                        Accepted formats: JPG, PNG, PDF.
                        Maximum size: 5MB.
                    </small>

                </div>

                <div class="upload-info">

                    <i class="fas fa-info-circle"></i>

                    Your payment will remain pending until an administrator verifies it.

                </div>

                <button
                    type="submit"
                    class="upload-submit-btn"
                    id="submitPaymentBtn">

                    <i class="fas fa-cloud-upload-alt"></i>

                    Submit Payment

                </button>

            </form>

        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("closeUploadModal")
        .addEventListener("click", closePaymentModal);

    modal.addEventListener("click", event => {

        if (event.target === modal) {
            closePaymentModal();
        }
    });

    document.getElementById("paymentUploadForm")
        .addEventListener("submit", submitPayment);
}

// =============================================
// OPEN PAYMENT MODAL
// =============================================

async function openPaymentModal() {

    const existingPayment = getCurrentMonthPayment();

    if (existingPayment) {

        const status = getPaymentStatus(
            existingPayment.paymentStatus
        );

        if (status === "Approved") {

            await Swal.fire({
                icon: "success",
                title: "Already Paid",
                text: "Your payment for this month has been approved.",
                confirmButtonColor: "#1769AA"
            });

            return;
        }

        if (status === "Pending") {

            await Swal.fire({
                icon: "info",
                title: "Payment Under Review",
                text: "You have already submitted a payment slip for this month. Please wait for administrator approval.",
                confirmButtonColor: "#1769AA"
            });

            return;
        }

        if (status === "Rejected") {

            const confirmed = await awaitSwalRejectedPayment();

            if (!confirmed) {
                return;
            }
        }
    }

    createPaymentModal();

    document.getElementById("paymentUploadModal")
        .classList.add("show");
}

// =============================================
// REJECTED PAYMENT CONFIRMATION
// =============================================

function awaitSwalRejectedPayment() {

    return Swal.fire({

        icon: "warning",

        title: "Previous Payment Rejected",

        text: "Your previous payment was rejected. Would you like to submit a new payment slip?",

        showCancelButton: true,

        confirmButtonText: "Upload Again",

        cancelButtonText: "Cancel",

        confirmButtonColor: "#1769AA"

    }).then(result => result.isConfirmed);
}

// =============================================
// CLOSE PAYMENT MODAL
// =============================================

function closePaymentModal() {

    const modal = document.getElementById("paymentUploadModal");

    if (modal) {
        modal.classList.remove("show");
    }
}

// =============================================
// SUBMIT PAYMENT SLIP
// =============================================

async function submitPayment(event) {

    event.preventDefault();

    const submitButton =
        document.getElementById("submitPaymentBtn");

    const month =
        document.getElementById("paymentMonth").value;

    const year =
        document.getElementById("paymentYear").value;

    const transactionId =
        document.getElementById("transactionId").value.trim();

    const receiptFile =
        document.getElementById("receiptFile").files[0];

    // -----------------------------------------
    // VALIDATION
    // -----------------------------------------

    if (!month || !year || !transactionId || !receiptFile) {

        Swal.fire({
            icon: "warning",
            title: "Missing Information",
            text: "Please complete all payment fields.",
            confirmButtonColor: "#1769AA"
        });

        return;
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "application/pdf"
    ];

    if (!allowedTypes.includes(receiptFile.type)) {

        Swal.fire({
            icon: "error",
            title: "Invalid File",
            text: "Only JPG, PNG and PDF files are allowed.",
            confirmButtonColor: "#1769AA"
        });

        return;
    }

    if (receiptFile.size > MAX_FILE_SIZE) {

        Swal.fire({
            icon: "error",
            title: "File Too Large",
            text: "Payment receipt must be smaller than 5MB.",
            confirmButtonColor: "#1769AA"
        });

        return;
    }

    if (receiptFile.size === 0) {

        Swal.fire({
            icon: "error",
            title: "Empty File",
            text: "Please select a valid receipt file.",
            confirmButtonColor: "#1769AA"
        });

        return;
    }

    // -----------------------------------------
    // PREPARE FORM DATA
    // -----------------------------------------

    const formData = new FormData();

    formData.append("paymentMonth", month);

    formData.append("paymentYear", year);

    formData.append("transactionId", transactionId);

    // Must match paymentUpload.single("receipt")
    formData.append("receipt", receiptFile);

    // -----------------------------------------
    // SUBMIT TO BACKEND
    // -----------------------------------------

    submitButton.disabled = true;

    submitButton.innerHTML = `
        <i class="fas fa-spinner fa-spin"></i>
        Uploading...
    `;

    try {

        const response = await fetch(
            `${API_URL}/bank-transfer`,
            {
                method: "POST",

                headers: getHeaders(),

                // Do not manually set Content-Type for FormData
                body: formData
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message || "Payment submission failed."
            );
        }

        closePaymentModal();

        await Swal.fire({
            icon: "success",
            title: "Payment Submitted!",
            text: data.message ||
                "Your payment slip was uploaded successfully. Please wait for admin approval.",
            confirmButtonColor: "#1769AA"
        });

        // Reload payment history and summary
        await loadPayments();

    } catch (error) {

        console.error("Payment Submission Error:", error);

        Swal.fire({
            icon: "error",
            title: "Upload Failed",
            text: error.message,
            confirmButtonColor: "#1769AA"
        });

    } finally {

        submitButton.disabled = false;

        submitButton.innerHTML = `
            <i class="fas fa-cloud-upload-alt"></i>
            Submit Payment
        `;
    }
}

// =============================================
// MOBILE SIDEBAR
// =============================================

function openSidebar() {

    sidebar.classList.add("show");

    sidebarOverlay.classList.add("show");
}

function closeSidebar() {

    sidebar.classList.remove("show");

    sidebarOverlay.classList.remove("show");
}

// =============================================
// LOGOUT
// =============================================

function handleLogout(event) {

    event.preventDefault();

    Swal.fire({

        title: "Are you sure?",

        text: "Do you want to logout from your account?",

        icon: "warning",

        showCancelButton: true,

        confirmButtonColor: "#001663",

        cancelButtonColor: "#8292A5",

        confirmButtonText: "Yes, Logout",

        cancelButtonText: "Cancel"

    }).then(result => {

        if (result.isConfirmed) {

            localStorage.removeItem("studentToken");

            sessionStorage.removeItem("studentToken");

            localStorage.removeItem("studentName");

            sessionStorage.removeItem("studentName");

            window.location.href = "../login.html";
        }
    });
}

// =============================================
// INITIALIZE PAGE
// =============================================

if (studentToken) {

    // Create payment upload modal
    createPaymentModal();

    // Upload Payment Button
if (payNowButton) {

    payNowButton.addEventListener("click", function () {

        console.log("Upload Payment button clicked!");

        openPaymentModal();

    });

} else {

    console.error("Upload Payment button not found!");

}

    // Mobile sidebar
    menuToggle.addEventListener("click", () => {

        if (sidebar.classList.contains("show")) {
            closeSidebar();
        } else {
            openSidebar();
        }
    });

    sidebarOverlay.addEventListener(
        "click",
        closeSidebar
    );

    document.querySelectorAll(".sidebar-menu .menu-link")
        .forEach(link => {

            link.addEventListener("click", closeSidebar);
        });

    // Logout
    logoutButton.addEventListener(
        "click",
        handleLogout
    );

    // ESC key
    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            closePaymentModal();

            closeSidebar();
        }
    });

    // Load payment records
    loadPayments();
}
