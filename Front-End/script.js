
// ================================
// EDU CORTEX - MAIN JAVASCRIPT
// ================================


// ================================
// SWEETALERT2 - COMMON THEME
// ================================

const sweetAlertTheme = {
    background: "#FFFFFF",
    color: "#25435F",
    confirmButtonColor: "#F87800",
    cancelButtonColor: "#64748B",
    customClass: {
        popup: "edu-cortex-swal"
    }
};


// ================================
// 1. MOBILE NAVIGATION
// ================================

const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");

if (menuBtn && navLinks) {

    menuBtn.addEventListener("click", function () {

        navLinks.classList.toggle("show");

        const icon = menuBtn.querySelector("i");

        if (icon) {

            if (navLinks.classList.contains("show")) {

                icon.classList.remove("fa-bars");
                icon.classList.add("fa-xmark");

            } else {

                icon.classList.remove("fa-xmark");
                icon.classList.add("fa-bars");

            }

        }

    });


    // Close menu when clicking navigation links
    navLinks.querySelectorAll("a").forEach(function (link) {

        link.addEventListener("click", function () {

            navLinks.classList.remove("show");

            const icon = menuBtn.querySelector("i");

            if (icon) {
                icon.classList.remove("fa-xmark");
                icon.classList.add("fa-bars");
            }

        });

    });

}


// ================================
// 2. ACTIVE NAVIGATION LINK
// ================================

const navigationLinks = document.querySelectorAll(".nav-links a");

navigationLinks.forEach(function (link) {

    link.addEventListener("click", function () {

        navigationLinks.forEach(function (item) {

            item.classList.remove("active");

        });

        this.classList.add("active");

    });

});


// ================================
// 3. PASSWORD SHOW / HIDE
// ================================

const togglePasswordBtn = document.getElementById("togglePassword");
const passwordInput = document.getElementById("password");

if (togglePasswordBtn && passwordInput) {

    togglePasswordBtn.addEventListener("click", function () {

        if (passwordInput.type === "password") {

            passwordInput.type = "text";

            this.classList.remove("fa-eye");
            this.classList.add("fa-eye-slash");

        } else {

            passwordInput.type = "password";

            this.classList.remove("fa-eye-slash");
            this.classList.add("fa-eye");

        }

    });

}


// =====================================
// 4. LOGIN FORM - STUDENT & ADMIN
// =====================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function (e) {

        e.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const role = document.getElementById("role").value;
        const remember = document.getElementById("remember").checked;

        if (!email || !password || !role) {

            Swal.fire({
                ...sweetAlertTheme,
                icon: "warning",
                title: "Missing Information!",
                text: "Please fill all fields.",
                confirmButtonText: "OK"
            });

            return;
        }

        if (role !== "student" && role !== "admin") {

            Swal.fire({
                ...sweetAlertTheme,
                icon: "warning",
                title: "Invalid User Role!",
                text: "Please select a valid user role.",
                confirmButtonText: "OK"
            });

            return;
        }

        // Select API according to user role
        const apiURL = role === "admin"
            ? "http://localhost:5000/api/students/admin/login"
            : "http://localhost:5000/api/students/login";

        try {

            const response = await fetch(apiURL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            const result = await response.json();

            if (response.ok && result.success) {

                const tokenKey = role === "admin"
                    ? "adminToken"
                    : "studentToken";

                const dataKey = role === "admin"
                    ? "adminData"
                    : "studentData";

                const userData = role === "admin"
                    ? result.admin
                    : result.student;

                // Clear previous login data
                localStorage.removeItem("adminToken");
                localStorage.removeItem("adminData");
                localStorage.removeItem("studentToken");
                localStorage.removeItem("studentData");

                sessionStorage.removeItem("adminToken");
                sessionStorage.removeItem("adminData");
                sessionStorage.removeItem("studentToken");
                sessionStorage.removeItem("studentData");

                // Save login session
                const storage = remember ? localStorage : sessionStorage;

                storage.setItem(tokenKey, result.token);
                storage.setItem(dataKey, JSON.stringify(userData));

                // Login Success Alert
                await Swal.fire({
                    ...sweetAlertTheme,
                    icon: "success",
                    title: "Login Successful!",
                    text: result.message || "Welcome to Edu Cortex!",
                    confirmButtonText: "Continue",
                    allowOutsideClick: false
                });

                // Redirect according to role
                if (role === "admin") {
                    window.location.href = "admin/admin-dashboard.html";
                } else {
                    window.location.href = "Student/student-dashboard.html";
                }

            } else {

                // Login Failed Alert
                Swal.fire({
                    ...sweetAlertTheme,
                    icon: "error",
                    title: "Login Failed!",
                    text: result.message || "Invalid email or password.",
                    confirmButtonText: "Try Again"
                });

            }

        } catch (error) {

            console.error("Login Error:", error);

            // Connection Error Alert
            Swal.fire({
                ...sweetAlertTheme,
                icon: "error",
                title: "Connection Failed!",
                text: "Please check your backend server and try again.",
                confirmButtonText: "OK"
            });

        }

    });

}



// ================================
// 5. STUDENT LOGOUT
// ================================

const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {

    logoutBtn.addEventListener("click", async function (e) {

        e.preventDefault();

        // Logout Confirmation Alert
        const result = await Swal.fire({
            ...sweetAlertTheme,
            icon: "warning",
            title: "Are You Sure?",
            text: "Do you want to logout from Edu Cortex?",
            showCancelButton: true,
            confirmButtonText: "Yes, Logout",
            cancelButtonText: "Cancel",
            reverseButtons: true,
            allowOutsideClick: false
        });

        if (result.isConfirmed) {

            // Remove login session
            localStorage.removeItem("studentToken");
            sessionStorage.clear();

            // Logout Success Alert
            await Swal.fire({
                ...sweetAlertTheme,
                icon: "success",
                title: "Logged Out!",
                text: "You have successfully logged out from Edu Cortex.",
                confirmButtonText: "OK",
                allowOutsideClick: false
            });

            window.location.href = "login.html";

        }

    });

}
