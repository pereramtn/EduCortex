
/* ==========================================
   EDU CORTEX - ADMIN STUDY MATERIALS
   BACKEND CONNECTED JAVASCRIPT
========================================== */

// ==========================================
// API CONFIGURATION
// ==========================================

const API_URL = "http://localhost:5000/api/study-materials";

const adminToken =
    localStorage.getItem("adminToken") ||
    sessionStorage.getItem("adminToken");

let materials = [];
let selectedFile = null;
let previewObjectURL = null;


// ==========================================
// GET HTML ELEMENTS
// ==========================================

const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");

const logoutBtn = document.getElementById("logoutBtn");

const materialForm = document.getElementById("materialForm");
const materialId = document.getElementById("materialId");

const materialTitle = document.getElementById("materialTitle");
const materialDescription = document.getElementById("materialDescription");
const materialGrade = document.getElementById("materialGrade");
const materialSubject = document.getElementById("materialSubject");
const materialFile = document.getElementById("materialFile");

const uploadArea = document.getElementById("uploadArea");
const uploadContent = document.getElementById("uploadContent");
const selectedFileBox = document.getElementById("selectedFile");
const selectedFileName = document.getElementById("selectedFileName");
const selectedFileSize = document.getElementById("selectedFileSize");
const removeFileBtn = document.getElementById("removeFileBtn");

const formHeading = document.getElementById("formHeading");
const saveButtonText = document.getElementById("saveButtonText");
const saveMaterialBtn = document.getElementById("saveMaterialBtn");
const fileRequired = document.getElementById("fileRequired");

const addMaterialBtn = document.getElementById("addMaterialBtn");
const cancelFormBtn = document.getElementById("cancelFormBtn");

const materialsTableBody = document.getElementById("materialsTableBody");

const searchInput = document.getElementById("searchInput");
const gradeFilter = document.getElementById("gradeFilter");
const typeFilter = document.getElementById("typeFilter");

const refreshBtn = document.getElementById("refreshBtn");

const totalMaterials = document.getElementById("totalMaterials");
const totalPDFs = document.getElementById("totalPDFs");
const totalVideos = document.getElementById("totalVideos");
const totalGrades = document.getElementById("totalGrades");
const materialsCount = document.getElementById("materialsCount");

// Preview elements
const previewModal = document.getElementById("previewModal");
const previewTitle = document.getElementById("previewTitle");
const previewDescription = document.getElementById("previewDescription");
const previewDetails = document.getElementById("previewDetails");
const previewContent = document.getElementById("previewContent");

const closePreviewBtn = document.getElementById("closePreviewBtn");
const closePreviewFooterBtn = document.getElementById("closePreviewFooterBtn");


// ==========================================
// AUTHENTICATION CHECK
// ==========================================

if (!adminToken) {

    Swal.fire({
        icon: "warning",
        title: "Login Required",
        text: "Please login as an administrator."
    }).then(() => {
        window.location.href = "../index.html";
    });

} else {

    initializePage();

}


// ==========================================
// INITIALIZE PAGE
// ==========================================

function initializePage() {

    setupSidebar();

    setupEventListeners();

    loadMaterials();

}


// ==========================================
// API REQUEST HELPER
// ==========================================

async function apiRequest(url, options = {}) {

    const headers = {
        ...(options.headers || {}),
        Authorization: `Bearer ${adminToken}`
    };

    const response = await fetch(url, {
        ...options,
        headers
    });

    if (response.status === 401 || response.status === 403) {

        throw new Error(
            "Your admin session is invalid or expired. Please login again."
        );

    }

    return response;

}


// ==========================================
// SIDEBAR
// ==========================================

function setupSidebar() {

    menuToggle.addEventListener("click", () => {

        sidebar.classList.toggle("show");
        sidebarOverlay.classList.toggle("show");

    });

    sidebarOverlay.addEventListener("click", closeSidebar);

}

function closeSidebar() {

    sidebar.classList.remove("show");
    sidebarOverlay.classList.remove("show");

}


// ==========================================
// EVENT LISTENERS
// ==========================================

function setupEventListeners() {

    materialForm.addEventListener("submit", handleMaterialSubmit);

    materialFile.addEventListener("change", handleFileSelection);

    removeFileBtn.addEventListener("click", clearSelectedFile);

    cancelFormBtn.addEventListener("click", resetMaterialForm);

    addMaterialBtn.addEventListener("click", () => {

        resetMaterialForm();

        document.getElementById("uploadSection").scrollIntoView({
            behavior: "smooth"
        });

    });

    refreshBtn.addEventListener("click", loadMaterials);

    searchInput.addEventListener("input", renderMaterials);

    gradeFilter.addEventListener("change", renderMaterials);

    typeFilter.addEventListener("change", renderMaterials);

    closePreviewBtn.addEventListener("click", closePreview);

    closePreviewFooterBtn.addEventListener("click", closePreview);

    previewModal.addEventListener("click", (event) => {

        if (event.target === previewModal) {
            closePreview();
        }

    });

    document.addEventListener("keydown", (event) => {

        if (event.key === "Escape") {
            closePreview();
        }

    });

    logoutBtn.addEventListener("click", (event) => {

        event.preventDefault();

        Swal.fire({
            title: "Logout?",
            text: "Are you sure you want to logout?",
            icon: "question",
            showCancelButton: true,
            confirmButtonColor: "#F87800",
            cancelButtonColor: "#6c757d",
            confirmButtonText: "Yes, Logout"
        }).then((result) => {

            if (result.isConfirmed) {

                localStorage.removeItem("adminToken");
                sessionStorage.removeItem("adminToken");

                window.location.href = "../index.html";

            }

        });

    });

    // Drag and drop
    uploadArea.addEventListener("dragover", (event) => {

        event.preventDefault();

        uploadArea.classList.add("drag-over");

    });

    uploadArea.addEventListener("dragleave", () => {

        uploadArea.classList.remove("drag-over");

    });

    uploadArea.addEventListener("drop", (event) => {

        event.preventDefault();

        uploadArea.classList.remove("drag-over");

        const file = event.dataTransfer.files[0];

        if (file) {
            setSelectedFile(file);
        }

    });

}


// ==========================================
// FILE VALIDATION
// ==========================================

function validateFile(file) {

    const allowedExtensions = [
        ".pdf",
        ".mp4",
        ".webm",
        ".mov"
    ];

    const extension = "." + file.name.split(".").pop().toLowerCase();

    const allowedMimeTypes = [
        "application/pdf",
        "video/mp4",
        "video/webm",
        "video/quicktime"
    ];

    if (!allowedExtensions.includes(extension)) {

        Swal.fire({
            icon: "error",
            title: "Invalid File",
            text: "Only PDF, MP4, WebM and MOV files are allowed."
        });

        return false;

    }

    if (!allowedMimeTypes.includes(file.type)) {

        Swal.fire({
            icon: "error",
            title: "Invalid File Type",
            text: "Please select a valid PDF or video file."
        });

        return false;

    }

    const maximumSize = 100 * 1024 * 1024;

    if (file.size > maximumSize) {

        Swal.fire({
            icon: "error",
            title: "File Too Large",
            text: "Maximum file size is 100MB."
        });

        return false;

    }

    return true;

}


// ==========================================
// FILE SELECTION
// ==========================================

function handleFileSelection() {

    const file = materialFile.files[0];

    if (!file) return;

    setSelectedFile(file);

}


function setSelectedFile(file) {

    if (!validateFile(file)) {

        materialFile.value = "";

        return;

    }

    selectedFile = file;

    selectedFileName.textContent = file.name;

    selectedFileSize.textContent = formatFileSize(file.size);

    uploadContent.hidden = true;

    selectedFileBox.hidden = false;

}


function clearSelectedFile() {

    selectedFile = null;

    materialFile.value = "";

    selectedFileBox.hidden = true;

    uploadContent.hidden = false;

}


function formatFileSize(bytes) {

    if (bytes < 1024) {
        return bytes + " Bytes";
    }

    if (bytes < 1024 * 1024) {
        return (bytes / 1024).toFixed(2) + " KB";
    }

    return (bytes / (1024 * 1024)).toFixed(2) + " MB";

}


// ==========================================
// LOAD ALL MATERIALS
// ==========================================

async function loadMaterials() {

    materialsTableBody.innerHTML = `
        <tr>
            <td colspan="6" class="loading-cell">
                <i class="fas fa-spinner fa-spin"></i>
                Loading study materials...
            </td>
        </tr>
    `;

    try {

        const response = await apiRequest(`${API_URL}/all`);

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Failed to load materials.");
        }

        materials = data.materials || [];

        updateStatistics();

        renderMaterials();

    } catch (error) {

        console.error("Load Materials Error:", error);

        materialsTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="error-cell">
                    ${escapeHTML(error.message)}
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


// ==========================================
// UPDATE STATISTICS
// ==========================================

function updateStatistics() {

    totalMaterials.textContent = materials.length;

    totalPDFs.textContent = materials.filter(
        item => item.materialType === "PDF"
    ).length;

    totalVideos.textContent = materials.filter(
        item => item.materialType === "Video"
    ).length;

    const grades = new Set(
        materials.map(item => item.grade)
    );

    totalGrades.textContent = grades.size;

}


// ==========================================
// RENDER MATERIALS TABLE
// ==========================================

function renderMaterials() {

    const searchValue = searchInput.value.trim().toLowerCase();

    const selectedGrade = gradeFilter.value;

    const selectedType = typeFilter.value;

    const filteredMaterials = materials.filter(item => {

        const matchesSearch =
            (item.title || "").toLowerCase().includes(searchValue) ||
            (item.subject || "").toLowerCase().includes(searchValue) ||
            (item.description || "").toLowerCase().includes(searchValue);

        const matchesGrade =
            !selectedGrade || item.grade === selectedGrade;

        const matchesType =
            !selectedType || item.materialType === selectedType;

        return matchesSearch && matchesGrade && matchesType;

    });

    materialsCount.textContent =
        `Showing ${filteredMaterials.length} of ${materials.length} materials`;

    if (filteredMaterials.length === 0) {

        materialsTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-cell">
                    <i class="fas fa-folder-open"></i>
                    <br><br>
                    No study materials found.
                </td>
            </tr>
        `;

        return;

    }

    materialsTableBody.innerHTML = filteredMaterials.map(item => {

        const isPDF = item.materialType === "PDF";

        const iconClass = isPDF ? "pdf" : "video";

        const icon = isPDF ? "fa-file-pdf" : "fa-video";

        return `
            <tr>

                <td>
                    <div class="material-info">

                        <div class="material-file-icon ${iconClass}">
                            <i class="fas ${icon}"></i>
                        </div>

                        <div>
                            <strong>${escapeHTML(item.title)}</strong>
                            <small>${escapeHTML(item.fileName)}</small>
                        </div>

                    </div>
                </td>

                <td>${escapeHTML(item.subject)}</td>

                <td>
                    <span class="grade-badge">
                        ${escapeHTML(item.grade)}
                    </span>
                </td>

                <td>
                    <span class="type-badge ${iconClass}">
                        ${escapeHTML(item.materialType)}
                    </span>
                </td>

                <td>${formatDate(item.createdAt)}</td>

                <td>
                    <div class="action-buttons">

                        <button
                            class="action-btn preview-btn"
                            title="Preview"
                            data-action="preview"
                            data-id="${escapeHTML(item._id)}"
                        >
                            <i class="fas fa-eye"></i>
                        </button>

                        <button
                            class="action-btn edit-btn"
                            title="Edit"
                            data-action="edit"
                            data-id="${escapeHTML(item._id)}"
                        >
                            <i class="fas fa-pen"></i>
                        </button>

                        <button
                            class="action-btn delete-btn"
                            title="Delete"
                            data-action="delete"
                            data-id="${escapeHTML(item._id)}"
                        >
                            <i class="fas fa-trash"></i>
                        </button>

                    </div>
                </td>

            </tr>
        `;

    }).join("");

    // Table action events
    materialsTableBody.querySelectorAll("[data-action]").forEach(button => {

        button.addEventListener("click", () => {

            const id = button.dataset.id;

            const action = button.dataset.action;

            if (action === "preview") {
                previewMaterial(id);
            }

            if (action === "edit") {
                editMaterial(id);
            }

            if (action === "delete") {
                deleteMaterial(id);
            }

        });

    });

}


// ==========================================
// UPLOAD / UPDATE MATERIAL
// ==========================================

async function handleMaterialSubmit(event) {

    event.preventDefault();

    const id = materialId.value;

    const isEditing = Boolean(id);

    if (!isEditing && !selectedFile) {

        Swal.fire({
            icon: "warning",
            title: "Select a File",
            text: "Please select a PDF or video file."
        });

        return;

    }

   

    const formData = new FormData();

    formData.append("title", materialTitle.value.trim());

    formData.append("description", materialDescription.value.trim());

    formData.append("grade", materialGrade.value);

    formData.append("subject", materialSubject.value.trim());

    if (selectedFile) {
        formData.append("materialFile", selectedFile);
    }

    const endpoint = isEditing
        ? `${API_URL}/${encodeURIComponent(id)}`
        : `${API_URL}/upload`;

    const method = isEditing ? "PUT" : "POST";

    saveMaterialBtn.disabled = true;

    saveButtonText.textContent = isEditing
        ? "Updating..."
        : "Uploading...";

    try {

        const response = await apiRequest(endpoint, {
            method,
            body: formData
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to save study material.");
        }

        await Swal.fire({
            icon: "success",
            title: "Success!",
            text: data.message,
            confirmButtonColor: "#1769AA"
        });

        resetMaterialForm();

        await loadMaterials();

    } catch (error) {

        console.error("Save Material Error:", error);

        Swal.fire({
            icon: "error",
            title: "Operation Failed",
            text: error.message
        });

    } finally {

        saveMaterialBtn.disabled = false;

        saveButtonText.textContent = materialId.value
            ? "Update Material"
            : "Upload Material";

    }

}


// ==========================================
// EDIT MATERIAL
// ==========================================

function editMaterial(id) {

    const material = materials.find(
        item => item._id === id
    );

    if (!material) {

        Swal.fire({
            icon: "error",
            title: "Not Found",
            text: "Study material could not be found."
        });

        return;

    }

    materialId.value = material._id;

    materialTitle.value = material.title || "";

    materialDescription.value = material.description || "";

    materialGrade.value = material.grade || "";

    materialSubject.value = material.subject || "";

    // File is optional while editing
    selectedFile = null;

    materialFile.value = "";

    selectedFileBox.hidden = true;

    uploadContent.hidden = false;

    fileRequired.textContent = "(Optional)";

    formHeading.textContent = "Edit Study Material";

    saveButtonText.textContent = "Update Material";

    document.getElementById("uploadSection").scrollIntoView({
        behavior: "smooth"
    });

}


// ==========================================
// RESET FORM
// ==========================================

function resetMaterialForm() {

    materialForm.reset();

    materialId.value = "";

    selectedFile = null;

    materialFile.value = "";

    selectedFileBox.hidden = true;

    uploadContent.hidden = false;

    fileRequired.textContent = "*";

    formHeading.textContent = "Upload Study Material";

    saveButtonText.textContent = "Upload Material";

}


// ==========================================
// DELETE MATERIAL
// ==========================================

async function deleteMaterial(id) {

    const material = materials.find(
        item => item._id === id
    );

    if (!material) return;

    const result = await Swal.fire({

        title: "Delete Study Material?",

        text: `Are you sure you want to delete "${material.title}"?`,

        icon: "warning",

        showCancelButton: true,

        confirmButtonColor: "#D94335",

        cancelButtonColor: "#6c757d",

        confirmButtonText: "Yes, Delete",

        cancelButtonText: "Cancel"

    });

    if (!result.isConfirmed) return;

    try {

        const response = await apiRequest(
            `${API_URL}/${encodeURIComponent(id)}`,
            {
                method: "DELETE"
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Failed to delete material.");
        }

        await Swal.fire({
            icon: "success",
            title: "Deleted!",
            text: data.message,
            confirmButtonColor: "#1769AA"
        });

        if (materialId.value === id) {
            resetMaterialForm();
        }

        await loadMaterials();

    } catch (error) {

        console.error("Delete Material Error:", error);

        Swal.fire({
            icon: "error",
            title: "Delete Failed",
            text: error.message
        });

    }

}


// ==========================================
// PREVIEW MATERIAL
// ==========================================

async function previewMaterial(id) {

    const material = materials.find(
        item => item._id === id
    );

    if (!material) return;

    previewTitle.textContent = material.title;

    previewDescription.textContent = material.description;

    previewDetails.innerHTML = `
        <span><i class="fas fa-graduation-cap"></i> ${escapeHTML(material.grade)}</span>
        <span><i class="fas fa-book"></i> ${escapeHTML(material.subject)}</span>
        <span><i class="fas ${material.materialType === "PDF" ? "fa-file-pdf" : "fa-video"}"></i> ${escapeHTML(material.materialType)}</span>
        <span><i class="fas fa-calendar"></i> ${formatDate(material.createdAt)}</span>
    `;

    previewContent.innerHTML = `
        <div class="preview-loading">
            <i class="fas fa-spinner fa-spin"></i>
            Loading preview...
        </div>
    `;

    previewModal.classList.add("show");

    try {

        const response = await apiRequest(
            `${API_URL}/${encodeURIComponent(id)}/download`
        );

        if (!response.ok) {

            let message = "Unable to load material preview.";

            try {
                const errorData = await response.json();
                message = errorData.message || message;
            } catch (_) {
                // Response was not JSON
            }

            throw new Error(message);

        }

        const blob = await response.blob();

        if (!blob.size) {
            throw new Error("The uploaded file is empty.");
        }

        // Release previous preview URL
        if (previewObjectURL) {
            URL.revokeObjectURL(previewObjectURL);
        }

        previewObjectURL = URL.createObjectURL(blob);

        if (material.materialType === "PDF") {

            previewContent.innerHTML = `
                <iframe
                    src="${previewObjectURL}"
                    title="PDF Preview"
                ></iframe>
            `;

        } else {

            previewContent.innerHTML = `
                <video controls autoplay>
                    <source
                        src="${previewObjectURL}"
                        type="${escapeHTML(material.fileType || "video/mp4")}"
                    >
                    Your browser does not support this video format.
                </video>
            `;

        }

    } catch (error) {

        console.error("Preview Material Error:", error);

        previewContent.innerHTML = `
            <div class="preview-error">
                <i class="fas fa-circle-exclamation"></i>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;

    }

}


// ==========================================
// CLOSE PREVIEW
// ==========================================

function closePreview() {

    previewModal.classList.remove("show");

    previewContent.innerHTML = "";

    if (previewObjectURL) {

        URL.revokeObjectURL(previewObjectURL);

        previewObjectURL = null;

    }

}


// ==========================================
// DATE FORMAT
// ==========================================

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


// ==========================================
// HTML ESCAPE
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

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
