
// =====================================
// STUDENT PROFILE PAGE
// LOAD DETAILS FROM BACKEND API
// =====================================

// Get logged-in student token
const token =
    localStorage.getItem("studentToken") ||
    sessionStorage.getItem("studentToken");

// =====================================
// DISPLAY TEXT
// =====================================
function setText(id, value) {

    const element = document.getElementById(id);

    if (element) {

        const displayValue =
            value !== undefined &&
            value !== null &&
            String(value).trim() !== ""
                ? String(value)
                : "Not provided";

        element.textContent = displayValue;
    }
}

// =====================================
// FORMAT DATE OF BIRTH
// =====================================
function formatDate(dateString) {

    if (!dateString) {
        return "Not provided";
    }

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
        return "Not provided";
    }

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

// =====================================
// LOAD STUDENT PROFILE FROM BACKEND
// =====================================
async function loadStudentProfile() {

    // Check login token
    if (!token) {

        await Swal.fire({
            icon: "warning",
            title: "Login Required",
            text: "Please login to view your profile."
        });

        window.location.href = "../login.html";
        return;
    }

    try {

        const response = await fetch(
            "http://localhost:5000/api/students/profile",
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {

            if (response.status === 401) {

                localStorage.removeItem("studentToken");
                sessionStorage.removeItem("studentToken");

                await Swal.fire({
                    icon: "error",
                    title: "Session Expired",
                    text: "Please login again."
                });

                window.location.href = "../login.html";
                return;
            }

            throw new Error(result.message || "Unable to load profile.");
        }

        // Get registered student details
        const studentDetails = result.student;

        // =====================================
        // STUDENT NAME
        // =====================================
        setText("topStudentName", studentDetails.fullName);
        setText("profileName", studentDetails.fullName);

        // =====================================
        // PROFILE CLASS
        // =====================================
        const profileClass = studentDetails.tuitionClass
            ? studentDetails.tuitionClass + " Student"
            : "ICT Student";

        setText("profileClass", profileClass);

        // =====================================
        // PERSONAL INFORMATION
        // =====================================
        setText("fullName", studentDetails.fullName);
        setText("dob", formatDate(studentDetails.dob));
        setText("gender", studentDetails.gender);
        setText("email", studentDetails.email);
        setText("phone", studentDetails.phone);
        setText("address", studentDetails.address);

        // =====================================
        // EDUCATION INFORMATION
        // =====================================
        setText("school", studentDetails.school);
        setText("grade", studentDetails.grade);
        setText("tuitionClass", studentDetails.tuitionClass);

        // =====================================
        // GUARDIAN INFORMATION
        // =====================================
        setText("guardian", studentDetails.guardian);
        setText("guardianPhone", studentDetails.guardianPhone);

        // =====================================
        // ACCOUNT INFORMATION
        // =====================================
        setText("accountEmail", studentDetails.email);
        setText("accountStatus", studentDetails.status);

        // Save basic student data for other frontend use
        const storage = localStorage.getItem("studentToken")
            ? localStorage
            : sessionStorage;

        storage.setItem("studentData", JSON.stringify({
            id: studentDetails._id,
            fullName: studentDetails.fullName,
            email: studentDetails.email,
            status: studentDetails.status
        }));

        console.log("Student profile loaded successfully!");

    } catch (error) {

        console.error("Profile Loading Error:", error);

        Swal.fire({
            icon: "error",
            title: "Profile Loading Failed",
            text: error.message || "Please try again later."
        });
    }
}

// Load profile when page opens
loadStudentProfile();


// =====================================
// MOBILE SIDEBAR
// =====================================
const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");

function openSidebar() {

    if (sidebar && sidebarOverlay && menuToggle) {
        sidebar.classList.add("show");
        sidebarOverlay.classList.add("show");
        menuToggle.setAttribute("aria-expanded", "true");
    }
}

function closeSidebar() {

    if (sidebar && sidebarOverlay && menuToggle) {
        sidebar.classList.remove("show");
        sidebarOverlay.classList.remove("show");
        menuToggle.setAttribute("aria-expanded", "false");
    }
}

if (menuToggle) {

    menuToggle.addEventListener("click", function () {

        if (sidebar && sidebar.classList.contains("show")) {
            closeSidebar();
        } else {
            openSidebar();
        }
    });
}

if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", closeSidebar);
}

document.querySelectorAll(".sidebar-menu .menu-link")
    .forEach(link => {

        link.addEventListener("click", closeSidebar);

    });


// =====================================
// LOGOUT
// =====================================
const logoutButton = document.getElementById("logoutBtn");

if (logoutButton) {

    logoutButton.addEventListener("click", function (event) {

        event.preventDefault();

        Swal.fire({
            title: "Are you sure?",
            text: "Do you want to logout from Edu Cortex?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#001663",
            cancelButtonColor: "#8292A5",
            confirmButtonText: "Yes, Logout",
            cancelButtonText: "Cancel"
        }).then((result) => {

            if (result.isConfirmed) {

                localStorage.removeItem("studentToken");
                localStorage.removeItem("studentData");

                sessionStorage.removeItem("studentToken");
                sessionStorage.removeItem("studentData");

                localStorage.removeItem("studentName");
                localStorage.removeItem("studentDetails");

                window.location.href = "../login.html";
            }
        });
    });
}
