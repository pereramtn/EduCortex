
const sweetAlertTheme = {
    background: "#FFFFFF",
    color: "#25435F",
    confirmButtonColor: "#F87800",
    customClass: {
        popup: "edu-cortex-swal"
    }
};

const resetForm = document.getElementById("resetPasswordForm");
const resetButton = document.getElementById("resetPasswordBtn");

resetForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    if (!token) {
        Swal.fire({
            ...sweetAlertTheme,
            icon: "error",
            title: "Invalid Reset Link!",
            text: "Please request a new password reset link."
        });
        return;
    }

    if (newPassword.length < 8) {
        Swal.fire({
            ...sweetAlertTheme,
            icon: "warning",
            title: "Weak Password!",
            text: "Your password must contain at least 8 characters."
        });
        return;
    }

    if (newPassword !== confirmPassword) {
        Swal.fire({
            ...sweetAlertTheme,
            icon: "warning",
            title: "Passwords Do Not Match!",
            text: "Please enter the same password in both fields."
        });
        return;
    }

    resetButton.disabled = true;
    resetButton.textContent = "Updating...";

    try {
        const response = await fetch(
            "http://localhost:5000/api/students/reset-password/" +
            encodeURIComponent(token),
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ newPassword })
            }
        );

        const result = await response.json();

        if (response.ok && result.success) {
            await Swal.fire({
                ...sweetAlertTheme,
                icon: "success",
                title: "Password Updated!",
                text: "Your password has been changed successfully.",
                confirmButtonText: "Go to Login",
                allowOutsideClick: false
            });

            window.location.href = "login.html";

        } else {
            Swal.fire({
                ...sweetAlertTheme,
                icon: "error",
                title: "Reset Failed!",
                text: result.message || "The reset link may have expired."
            });
        }

    } catch (error) {
        console.error("Reset Password Error:", error);

        Swal.fire({
            ...sweetAlertTheme,
            icon: "error",
            title: "Connection Failed!",
            text: "Please check your backend server."
        });

    } finally {
        resetButton.disabled = false;
        resetButton.innerHTML =
            'Update Password <i class="fas fa-check"></i>';
    }
});
