
const sweetAlertTheme = {
    background: "#FFFFFF",
    color: "#25435F",
    confirmButtonColor: "#F87800",
    cancelButtonColor: "#64748B",
    customClass: {
        popup: "edu-cortex-swal"
    }
};

const forgotPasswordForm = document.getElementById("forgotPasswordForm");
const sendResetBtn = document.getElementById("sendResetBtn");

forgotPasswordForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();

    if (!email) {
        Swal.fire({
            ...sweetAlertTheme,
            icon: "warning",
            title: "Email Required!",
            text: "Please enter your registered email address."
        });
        return;
    }

    sendResetBtn.disabled = true;
    sendResetBtn.innerHTML =
        '<i class="fas fa-spinner fa-spin"></i> Sending...';

    try {
        const response = await fetch(
            "http://localhost:5000/api/students/forgot-password",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email })
            }
        );

        const result = await response.json();

        if (response.ok && result.success) {
            await Swal.fire({
                ...sweetAlertTheme,
                icon: "success",
                title: "Check Your Email!",
                text: result.message ||
                    "If the account exists, a password reset link will be sent to your email.",
                confirmButtonText: "OK"
            });

            forgotPasswordForm.reset();
        } else {
            Swal.fire({
                ...sweetAlertTheme,
                icon: "error",
                title: "Request Failed!",
                text: result.message || "Unable to process your request."
            });
        }

    } catch (error) {
        console.error("Forgot Password Error:", error);

        Swal.fire({
            ...sweetAlertTheme,
            icon: "error",
            title: "Connection Failed!",
            text: "Please check your backend server and try again."
        });

    } finally {
        sendResetBtn.disabled = false;
        sendResetBtn.innerHTML =
            'Send Reset Link <i class="fas fa-paper-plane"></i>';
    }
});
