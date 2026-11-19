
// =============================================
// EDU CORTEX - STUDENT STUDY MATERIALS
// CONNECTED WITH MONGODB API
// =============================================

const API_URL = "http://localhost:5000/api/study-materials";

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
        text: "Please login to access study materials.",
         confirmButtonColor: "#F87800"
    }).then(() => {
        window.location.href = "login.html";
    });

} 

// =============================================
// ELEMENTS
// =============================================

const materialsGrid = document.getElementById("materialsGrid");

const notesCount = document.getElementById("notesCount");
const videosCount = document.getElementById("videosCount");
const subjectsCount = document.getElementById("subjectsCount");

const searchInput = document.getElementById("searchInput");
const subjectFilter = document.getElementById("subjectFilter");
const typeFilter = document.getElementById("typeFilter");

const noResults = document.getElementById("noResults");

const studentName = document.getElementById("studentName");

const videoModal = document.getElementById("videoModal");
const closeVideoModal = document.getElementById("closeVideoModal");

const videoTitle = document.getElementById("videoTitle");
const pdfFrame = document.getElementById("pdfFrame");
const videoPlayer = document.getElementById("videoPlayer");

const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");
const logoutBtn = document.getElementById("logoutBtn");

// =============================================
// VARIABLES
// =============================================

let materials = [];

let currentPreviewURL = null;

// =============================================
// AUTH HEADERS
// =============================================

const getAuthHeaders = () => {
    return {
        Authorization: `Bearer ${studentToken}`
    };
};

// =============================================
// LOAD STUDENT MATERIALS
// =============================================

async function loadMaterials() {

    if (!studentToken) return;

    try {

        materialsGrid.innerHTML = `
            <p style="grid-column:1/-1;text-align:center;padding:30px;">
                <i class="fas fa-spinner fa-spin"></i>
                Loading study materials...
            </p>
        `;

        const response = await fetch(
            `${API_URL}/student`,
            {
                method: "GET",
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (response.status === 401 || response.status === 403) {
            throw new Error("Your session has expired. Please login again.");
        }

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Failed to load study materials."
            );
        }

        materials = data.materials || [];
        // Display student name
if (studentName) {

    studentName.textContent =
        data.student?.fullName ||
        localStorage.getItem("studentName") ||
        "Student";

}

        updateSummaryCards();

        populateSubjectFilter();

        displayMaterials(materials);

    } catch (error) {

        console.error("Load Study Materials Error:", error);

        materialsGrid.innerHTML = "";

        noResults.style.display = "block";

        noResults.innerHTML = `
            <i class="fas fa-exclamation-circle"></i>
            <h3>Unable to Load Materials</h3>
            <p>${escapeHTML(error.message)}</p>
        `;

        if (
            error.message.includes("session has expired") ||
            error.message.includes("Please login")
        ) {
            Swal.fire({
                icon: "warning",
                title: "Session Expired",
                text: error.message
            }).then(() => {
                logoutStudent();
            });
        }
    }
}

// =============================================
// UPDATE SUMMARY CARDS
// =============================================

function updateSummaryCards() {

    const pdfCount = materials.filter(
        item => item.materialType === "PDF"
    ).length;

    const videoCount = materials.filter(
        item => item.materialType === "Video"
    ).length;

    const subjects = new Set(
        materials.map(item => item.subject).filter(Boolean)
    );

    notesCount.textContent = pdfCount;

    videosCount.textContent = videoCount;

    subjectsCount.textContent = subjects.size;
}

// =============================================
// POPULATE SUBJECT FILTER
// =============================================

function populateSubjectFilter() {

    const subjects = [
        ...new Set(
            materials
                .map(item => item.subject)
                .filter(Boolean)
        )
    ].sort();

    subjectFilter.innerHTML = `
        <option value="all">All Subjects</option>
    `;

    subjects.forEach(subject => {

        const option = document.createElement("option");

        option.value = subject;
        option.textContent = subject;

        subjectFilter.appendChild(option);
    });
}

// =============================================
// DISPLAY MATERIAL CARDS
// =============================================

function displayMaterials(list) {

    materialsGrid.innerHTML = "";

  if (!list.length) {

    noResults.style.display = "block";

    noResults.innerHTML = `
        <i class="fas fa-folder-open"></i>
        <h3>No Materials Found</h3>
        <p>Try changing your search or filter options.</p>
    `;

    return;
}

    noResults.style.display = "none";

    list.forEach(material => {

        const isPDF = material.materialType === "PDF";

        const card = document.createElement("div");

        card.className = "material-card";

        const iconClass = isPDF
            ? "pdf"
            : "video";

        const iconName = isPDF
            ? "fa-file-pdf"
            : "fa-video";

        const typeLabel = isPDF
            ? "LECTURE NOTE"
            : "LECTURE VIDEO";

        const typeClass = isPDF
            ? "note"
            : "video";

        const actionLabel = isPDF
            ? "View PDF"
            : "Watch Video";

        const fileSize = formatFileSize(material.fileSize);

        const date = material.createdAt
            ? new Date(material.createdAt).toLocaleDateString()
            : "Not available";

        card.innerHTML = `
            <div class="material-top">

                <div class="file-icon ${iconClass}">
                    <i class="fas ${iconName}"></i>
                </div>

                <span class="material-type ${typeClass}">
                    ${typeLabel}
                </span>

            </div>

            <h3>${escapeHTML(material.title)}</h3>

            <p class="material-description">
                ${escapeHTML(material.description)}
            </p>

            <span class="material-subject">
                ${escapeHTML(material.subject)}
            </span>

            <div class="material-info">

                <span>
                    <i class="fas fa-graduation-cap"></i>
                    ${escapeHTML(material.grade)}
                </span>

                <span>
                    <i class="fas fa-calendar"></i>
                    ${date}
                </span>

                <span>
                    <i class="fas fa-file"></i>
                    ${fileSize}
                </span>

            </div>

            <button
                class="material-btn preview-btn"
                data-id="${escapeHTML(material._id)}"
                type="button">

                <i class="fas ${isPDF ? "fa-eye" : "fa-play"}"></i>
                ${actionLabel}

            </button>

            <button
                class="material-btn download download-btn"
                data-id="${escapeHTML(material._id)}"
                type="button"
                style="margin-top:9px;">

                <i class="fas fa-download"></i>
                Download

            </button>
        `;

        materialsGrid.appendChild(card);
    });
}

// =============================================
// FILTER MATERIALS
// =============================================

function filterMaterials() {

    const searchValue = searchInput.value
        .trim()
        .toLowerCase();

    const selectedSubject = subjectFilter.value;

    const selectedType = typeFilter.value;

    const filteredMaterials = materials.filter(material => {

        const title = (material.title || "").toLowerCase();

        const description = (
            material.description || ""
        ).toLowerCase();

        const subject = (
            material.subject || ""
        ).toLowerCase();

        const matchesSearch =
            title.includes(searchValue) ||
            description.includes(searchValue) ||
            subject.includes(searchValue);

        const matchesSubject =
            selectedSubject === "all" ||
            material.subject === selectedSubject;

        const matchesType =
            selectedType === "all" ||
            (selectedType === "note" &&
                material.materialType === "PDF") ||
            (selectedType === "video" &&
                material.materialType === "Video");

        return (
            matchesSearch &&
            matchesSubject &&
            matchesType
        );
    });

    displayMaterials(filteredMaterials);
}

// =============================================
// PREVIEW MATERIAL
// =============================================

async function previewMaterial(materialId) {

    const material = materials.find(
        item => item._id === materialId
    );

    if (!material) return;

    try {

        videoTitle.textContent = material.title;

        pdfFrame.style.display = "none";
        videoPlayer.style.display = "none";

        videoPlayer.pause();

        pdfFrame.src = "";

        videoPlayer.removeAttribute("src");

        if (currentPreviewURL) {
            URL.revokeObjectURL(currentPreviewURL);
            currentPreviewURL = null;
        }

        videoModal.classList.add("show");

        Swal.fire({
            title: "Loading Material...",
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        const response = await fetch(
            `${API_URL}/student/${encodeURIComponent(materialId)}/download`,
            {
                method: "GET",
                headers: getAuthHeaders()
            }
        );

        if (!response.ok) {

            let message = "Unable to open material.";

            try {
                const errorData = await response.json();
                message = errorData.message || message;
            } catch (_) {}

            throw new Error(message);
        }

        const blob = await response.blob();

        currentPreviewURL = URL.createObjectURL(blob);

        Swal.close();

        if (material.materialType === "PDF") {

            pdfFrame.src = currentPreviewURL;

            pdfFrame.style.display = "block";

        } else {

            videoPlayer.src = currentPreviewURL;

            videoPlayer.style.display = "block";

            videoPlayer.load();
        }

    } catch (error) {

        Swal.close();

        closePreviewModal();

        console.error("Preview Material Error:", error);

        Swal.fire({
            icon: "error",
            title: "Preview Failed",
            text: error.message
        });
    }
}

// =============================================
// DOWNLOAD MATERIAL
// =============================================

async function downloadMaterial(materialId) {

    const material = materials.find(
        item => item._id === materialId
    );

    if (!material) return;

    try {

        Swal.fire({
            title: "Preparing Download...",
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        const response = await fetch(
            `${API_URL}/student/${encodeURIComponent(materialId)}/download`,
            {
                method: "GET",
                headers: getAuthHeaders()
            }
        );

        if (!response.ok) {

            let message = "Download failed.";

            try {
                const errorData = await response.json();
                message = errorData.message || message;
            } catch (_) {}

            throw new Error(message);
        }

        const blob = await response.blob();

        const downloadURL = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = downloadURL;

        link.download = material.fileName || "study-material";

        document.body.appendChild(link);

        link.click();

        link.remove();

        URL.revokeObjectURL(downloadURL);

        Swal.close();

        Swal.fire({
            icon: "success",
            title: "Download Started",
            text: "Your study material is downloading.",
            timer: 1800,
            showConfirmButton: false
        });

    } catch (error) {

        Swal.close();

        console.error("Download Material Error:", error);

        Swal.fire({
            icon: "error",
            title: "Download Failed",
            text: error.message
        });
    }
}

// =============================================
// CLOSE PREVIEW MODAL
// =============================================

function closePreviewModal() {

    videoModal.classList.remove("show");

    pdfFrame.src = "";

    pdfFrame.style.display = "none";

    videoPlayer.pause();

    videoPlayer.removeAttribute("src");

    videoPlayer.load();

    videoPlayer.style.display = "none";

    if (currentPreviewURL) {

        URL.revokeObjectURL(currentPreviewURL);

        currentPreviewURL = null;
    }
}

// =============================================
// FORMAT FILE SIZE
// =============================================

function formatFileSize(bytes) {

    if (!bytes || bytes <= 0) {
        return "Unknown size";
    }

    if (bytes < 1024 * 1024) {
        return (bytes / 1024).toFixed(1) + " KB";
    }

    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

// =============================================
// ESCAPE HTML
// =============================================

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

// =============================================
// MOBILE SIDEBAR
// =============================================

if (menuToggle) {

    menuToggle.addEventListener("click", () => {

        sidebar.classList.toggle("show");

        sidebarOverlay.classList.toggle("show");
    });
}

if (sidebarOverlay) {

    sidebarOverlay.addEventListener("click", () => {

        sidebar.classList.remove("show");

        sidebarOverlay.classList.remove("show");
    });
}

// =============================================
// LOGOUT
// =============================================

function logoutStudent() {

    localStorage.removeItem("studentToken");

    sessionStorage.removeItem("studentToken");

    window.location.href = "../login.html";
}

if (logoutBtn) {

    logoutBtn.addEventListener("click", event => {

        event.preventDefault();

        Swal.fire({
            title: "Logout?",
            text: "Are you sure you want to logout?",
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Yes, Logout",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#F87800"
        }).then(result => {

            if (result.isConfirmed) {
                logoutStudent();
            }
        });
    });
}

// =============================================
// EVENT LISTENERS
// =============================================

searchInput.addEventListener("input", filterMaterials);

subjectFilter.addEventListener("change", filterMaterials);

typeFilter.addEventListener("change", filterMaterials);

// Card buttons
materialsGrid.addEventListener("click", event => {

    const previewButton = event.target.closest(".preview-btn");

    const downloadButton = event.target.closest(".download-btn");

    if (previewButton) {

        previewMaterial(previewButton.dataset.id);
    }

    if (downloadButton) {

        downloadMaterial(downloadButton.dataset.id);
    }
});

// Close modal
closeVideoModal.addEventListener(
    "click",
    closePreviewModal
);

videoModal.addEventListener("click", event => {

    if (event.target === videoModal) {
        closePreviewModal();
    }
});

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closePreviewModal();
    }
});

// =============================================
// INITIALIZE PAGE
// =============================================

if (studentToken) {
    loadMaterials();
}
