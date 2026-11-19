
// ================================
// EDU CORTEX STUDENT REGISTRATION
// FRONTEND + BACKEND API
// ================================


// PASSWORD SHOW / HIDE
function togglePassword(id, icon) {

    const password = document.getElementById(id);

    if (password.type === "password") {

        password.type = "text";

        icon.classList.remove("fa-eye");
        icon.classList.add("fa-eye-slash");

    } else {

        password.type = "password";

        icon.classList.remove("fa-eye-slash");
        icon.classList.add("fa-eye");

    }

}


// =====================================
// SWEETALERT - EDU CORTEX ORANGE THEME
// =====================================

const Toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true,
    background: "#FFFFFF",
    color: "#25435F"
});

// Common SweetAlert theme
const sweetAlertTheme = {
    background: "#FFFFFF",
    color: "#25435F",
    confirmButtonColor: "#F87800",
    cancelButtonColor: "#64748B",
    customClass: {
        popup: "edu-cortex-swal"
    }
};


// BACKEND API URL
const API_URL = "http://localhost:5000/api/students/register";


// REGISTRATION FORM
document.getElementById("registerForm").addEventListener("submit", async function(e) {

    e.preventDefault();

    const form = document.getElementById("registerForm");

    // GET FORM VALUES
    const fullName = document.getElementById("fullName").value.trim();
    const dob = document.getElementById("dob").value;
    const gender = document.getElementById("gender").value;
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const address = document.getElementById("address").value.trim();

    const school = document.getElementById("school").value.trim();
    const grade = document.getElementById("grade").value;
    const tuitionClass = document.getElementById("tuitionClass").value;

    const guardian = document.getElementById("guardian").value.trim();
    const guardianPhone = document.getElementById("guardianPhone").value.trim();

    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    const terms = document.getElementById("terms").checked;


    // EMPTY FIELD VALIDATION
    if (
        !fullName || !dob || !gender || !email ||
        !phone || !address || !school || !grade ||
        !tuitionClass || !guardian || !guardianPhone ||
        !password || !confirmPassword
    ) {

        Swal.fire({
            ...sweetAlertTheme,
            icon: "warning",
            title: "Missing Information!",
            text: "Please fill in all required fields.",
            confirmButtonText: "OK"
        });

        return;
    }


    // NAME VALIDATION
    if (fullName.length < 3 || !/^[\p{L}\s.'-]+$/u.test(fullName)) {

        Swal.fire({
            ...sweetAlertTheme,
            icon: "error",
            title: "Invalid Name!",
            text: "Please enter a valid full name.",
            confirmButtonText: "OK"
        });

        return;
    }


    // EMAIL VALIDATION
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {

        Swal.fire({
            ...sweetAlertTheme,
            icon: "error",
            title: "Invalid Email!",
            text: "Please enter a valid email address.",
            confirmButtonText: "OK"
        });

        return;
    }


    // PHONE VALIDATION - SRI LANKA
    const phonePattern = /^(?:\+94|0)7[0-9]{8}$/;

    if (!phonePattern.test(phone)) {

        Swal.fire({
            ...sweetAlertTheme,
            icon: "error",
            title: "Invalid Contact Number!",
            text: "Enter a valid Sri Lankan mobile number.",
            confirmButtonText: "OK"
        });

        return;
    }


    // GUARDIAN PHONE VALIDATION
    if (!phonePattern.test(guardianPhone)) {

        Swal.fire({
            ...sweetAlertTheme,
            icon: "error",
            title: "Invalid Guardian Number!",
            text: "Enter a valid guardian contact number.",
            confirmButtonText: "OK"
        });

        return;
    }


    // DATE OF BIRTH VALIDATION
    const birthDate = new Date(dob + "T00:00:00");

    if (
        Number.isNaN(birthDate.getTime()) ||
        birthDate >= new Date(new Date().toDateString())
    ) {

        Swal.fire({
            ...sweetAlertTheme,
            icon: "error",
            title: "Invalid Date of Birth!",
            text: "Date of birth cannot be today or a future date.",
            confirmButtonText: "OK"
        });

        return;
    }


    // PASSWORD VALIDATION
    if (password.length < 8) {

        Swal.fire({
            ...sweetAlertTheme,
            icon: "warning",
            title: "Weak Password!",
            text: "Password must contain at least 8 characters.",
            confirmButtonText: "OK"
        });

        return;
    }


    // PASSWORD MATCH VALIDATION
    if (password !== confirmPassword) {

        Swal.fire({
            ...sweetAlertTheme,
            icon: "error",
            title: "Password Mismatch!",
            text: "Password and Confirm Password do not match.",
            confirmButtonText: "OK"
        });

        return;
    }


    // TERMS VALIDATION
    if (!terms) {

        Swal.fire({
            ...sweetAlertTheme,
            icon: "warning",
            title: "Terms Required!",
            text: "Please accept the Terms & Conditions.",
            confirmButtonText: "OK"
        });

        return;
    }


    // SEND DATA TO BACKEND
    try {

        Swal.fire({
            ...sweetAlertTheme,
            title: "Please Wait...",
            text: "Registering your account.",
            allowOutsideClick: false,
            allowEscapeKey: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        const response = await fetch(API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                fullName,
                dob,
                gender,
                email,
                phone,
                address,
                school,
                grade,
                tuitionClass,
                guardian,
                guardianPhone,
                password

            })

        });


        const result = await response.json();


        // REGISTRATION SUCCESS
        if (response.ok && result.success) {

            Swal.fire({

                ...sweetAlertTheme,

                icon: "success",

                title: "Registration Successful!",

                html: `
                    <p>Welcome to <b style="color:#F87800">Edu Cortex!</b></p>
                    <p>Your account has been created successfully.</p>
                `,

                confirmButtonText: "Continue to Login",

                allowOutsideClick: false

            }).then((alertResult) => {

                if (alertResult.isConfirmed) {

                    form.reset();

                    window.location.href = "login.html";

                }

            });

        } else {

            // BACKEND ERROR
            Swal.fire({

                ...sweetAlertTheme,

                icon: "error",

                title: "Registration Failed!",

                text: result.message || "Unable to register. Please try again.",

                confirmButtonText: "Try Again"

            });

        }

    } catch (error) {

        console.error("Registration Error:", error);

        // SERVER CONNECTION ERROR
        Swal.fire({

            ...sweetAlertTheme,

            icon: "error",

            title: "Connection Failed!",

            text: "Cannot connect to the server. Please make sure the backend is running.",

            confirmButtonText: "OK"

        });

    }

});
