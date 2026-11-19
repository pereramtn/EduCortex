
// =====================================
// STUDENT CLASS SCHEDULE
// CONNECT WITH MONGODB BACKEND
// =====================================


// =====================================
// STUDENT LOGIN DETAILS
// =====================================

const studentToken =
    localStorage.getItem("studentToken") ||
    sessionStorage.getItem("studentToken");

const studentData =
    localStorage.getItem("studentData") ||
    sessionStorage.getItem("studentData");


// =====================================
// STUDENT NAME
// =====================================

let studentDetails = {};

try {
    studentDetails = JSON.parse(studentData) || {};
} catch (error) {
    studentDetails = {};
}

document.getElementById("studentName").textContent =
    studentDetails.fullName || "Student";


// =====================================
// CHECK LOGIN
// =====================================

if (!studentToken) {

    Swal.fire({
        icon: "warning",
        title: "Login Required",
        text: "Please login to view your class schedule."
    }).then(() => {
        window.location.href = "../login.html";
    });

}


// =====================================
// CALENDAR ELEMENTS
// =====================================

const calendarDays = document.getElementById("calendarDays");

const monthYear = document.getElementById("monthYear");

const prevMonth = document.getElementById("prevMonth");

const nextMonth = document.getElementById("nextMonth");


// =====================================
// CLASS SCHEDULE DATA
// =====================================

// Database records will be loaded here.

let classSchedule = {};


// Start with current month

let currentDate = new Date();

currentDate.setDate(1);


// =====================================
// GET TODAY DATE
// =====================================

function getTodayDate() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, "0");

    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


// =====================================
// FORMAT DATE
// =====================================

function formatDate(year, month, day) {

    const formattedMonth = String(month + 1).padStart(2, "0");

    const formattedDay = String(day).padStart(2, "0");

    return `${year}-${formattedMonth}-${formattedDay}`;

}


// =====================================
// LOAD CLASSES FROM BACKEND
// =====================================

async function loadStudentClasses() {

    try {

        const response = await fetch(
            "http://localhost:5000/api/classes/student/my-classes",
            {
                method: "GET",

                headers: {
                    "Authorization": `Bearer ${studentToken}`
                }
            }
        );


        const data = await response.json();


        if (!response.ok || !data.success) {

            throw new Error(
                data.message || "Unable to load class schedule."
            );

        }


        // Update student details from backend

        document.getElementById("studentName").textContent =
            data.student.fullName || "Student";


        // Reset previous records

        classSchedule = {};


        // Convert database classes into calendar records

        data.classes.forEach((classItem) => {

            // Convert MongoDB date to YYYY-MM-DD

            const dateKey = new Date(classItem.classDate)
                .toISOString()
                .slice(0, 10);


            // Calculate class status

            const today = getTodayDate();

            const status = dateKey < today
                ? "completed"
                : "upcoming";


            // Store class details

            classSchedule[dateKey] = {

                id: classItem._id,

                subject: classItem.subject,

                time: `${classItem.startTime} - ${classItem.endTime}`,

                location: classItem.location,

                lecturer: classItem.lecturer,

                status: status

            };

        });


        // Generate calendar after loading database records

        generateCalendar();


    } catch (error) {

        console.error("Schedule Loading Error:", error);


        Swal.fire({
            icon: "error",
            title: "Schedule Loading Failed",
            text: error.message
        });

    }

}


// =====================================
// GENERATE CALENDAR
// =====================================

function generateCalendar() {

    calendarDays.innerHTML = "";

    const year = currentDate.getFullYear();

    const month = currentDate.getMonth();


    // First day of month

    const firstDay = new Date(year, month, 1).getDay();


    // Total days in month

    const totalDays = new Date(year, month + 1, 0).getDate();


    // Monday-first calendar

    const startingDay = (firstDay + 6) % 7;


    // Today's date

    const today = new Date();


    // Display month and year

    monthYear.textContent = currentDate.toLocaleDateString(
        "en-US",
        {
            month: "long",
            year: "numeric"
        }
    );


    // Empty cells before first date

    for (let i = 0; i < startingDay; i++) {

        const emptyCell = document.createElement("div");

        emptyCell.className = "calendar-day empty";

        calendarDays.appendChild(emptyCell);

    }


    // Generate dates

    for (let day = 1; day <= totalDays; day++) {

        const dateKey = formatDate(year, month, day);

        const record = classSchedule[dateKey];

        const dayElement = document.createElement("button");

        dayElement.type = "button";

        dayElement.className = "calendar-day";


        // Date number

        dayElement.innerHTML = `
            <span class="day-number">${day}</span>
        `;


        // Highlight today

        if (
            today.getFullYear() === year &&
            today.getMonth() === month &&
            today.getDate() === day
        ) {

            dayElement.classList.add("today");

        }


        // Completed class

        if (record && record.status === "completed") {

            dayElement.classList.add("completed");

            dayElement.innerHTML += `
                <span class="day-status">
                    <i class="fas fa-check"></i> Completed
                </span>
            `;

            dayElement.setAttribute(
                "aria-label",
                `${dateKey}: Completed class`
            );

            dayElement.addEventListener("click", function () {

                showClassDetails(dateKey, record);

            });

        }


        // Upcoming class

        else if (record && record.status === "upcoming") {

            dayElement.classList.add("upcoming");

            dayElement.innerHTML += `
                <span class="day-status">
                    <i class="fas fa-clock"></i> Upcoming
                </span>
            `;

            dayElement.setAttribute(
                "aria-label",
                `${dateKey}: Upcoming class`
            );

            dayElement.addEventListener("click", function () {

                showClassDetails(dateKey, record);

            });

        }


        // No class

        else {

            dayElement.classList.add("no-class");

            dayElement.disabled = true;

            dayElement.setAttribute(
                "aria-label",
                `No class scheduled on ${dateKey}`
            );

        }


        calendarDays.appendChild(dayElement);

    }


    // Remaining empty cells

    const totalCells = startingDay + totalDays;

    const remainingCells = (7 - (totalCells % 7)) % 7;


    for (let i = 0; i < remainingCells; i++) {

        const emptyCell = document.createElement("div");

        emptyCell.className = "calendar-day empty";

        calendarDays.appendChild(emptyCell);

    }

}


// =====================================
// MONTH NAVIGATION
// =====================================

prevMonth.addEventListener("click", function () {

    currentDate.setMonth(currentDate.getMonth() - 1);

    generateCalendar();

});


nextMonth.addEventListener("click", function () {

    currentDate.setMonth(currentDate.getMonth() + 1);

    generateCalendar();

});


// =====================================
// MODAL ELEMENTS
// =====================================

const classModal = document.getElementById("classModal");

const modalIcon = document.getElementById("modalIcon");

const modalTitle = document.getElementById("modalTitle");

const modalDate = document.getElementById("modalDate");

const modalSubject = document.getElementById("modalSubject");

const modalTime = document.getElementById("modalTime");

const modalLocation = document.getElementById("modalLocation");

const modalLecturer = document.getElementById("modalLecturer");

const modalStatus = document.getElementById("modalStatus");


// =====================================
// SHOW CLASS DETAILS
// =====================================

function showClassDetails(dateKey, record) {

    const selectedDate = new Date(dateKey + "T00:00:00");

    const formattedDate = selectedDate.toLocaleDateString(
        "en-US",
        {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        }
    );


    // Display database details

    modalDate.textContent = formattedDate;

    modalSubject.textContent = record.subject;

    modalTime.textContent = record.time;

    modalLocation.textContent = record.location;

    modalLecturer.textContent = record.lecturer;


    // Remove previous modal styles

    modalIcon.classList.remove(
        "completed-modal-icon",
        "upcoming-modal-icon"
    );


    // Completed class

    if (record.status === "completed") {

        modalTitle.textContent = "ICT Class Completed";

        modalStatus.textContent = "Completed";

        modalStatus.style.color = "#159B61";

        modalIcon.classList.add("completed-modal-icon");

        modalIcon.innerHTML = `
            <i class="fas fa-check-circle"></i>
        `;

    }


    // Upcoming class

    else {

        modalTitle.textContent = "Upcoming ICT Class";

        modalStatus.textContent = "Upcoming";

        modalStatus.style.color = "#F87800";

        modalIcon.classList.add("upcoming-modal-icon");

        modalIcon.innerHTML = `
            <i class="fas fa-clock"></i>
        `;

    }


    // Show modal

    classModal.classList.add("show");

}


// =====================================
// CLOSE MODAL
// =====================================

function closeClassModal() {

    classModal.classList.remove("show");

}


document.getElementById("closeModal").addEventListener(
    "click",
    closeClassModal
);


document.getElementById("modalOk").addEventListener(
    "click",
    closeClassModal
);


classModal.addEventListener("click", function (event) {

    if (event.target === classModal) {

        closeClassModal();

    }

});


// =====================================
// MOBILE SIDEBAR
// =====================================

const sidebar = document.getElementById("sidebar");

const menuToggle = document.getElementById("menuToggle");

const sidebarOverlay = document.getElementById("sidebarOverlay");


function openSidebar() {

    sidebar.classList.add("show");

    sidebarOverlay.classList.add("show");

}


function closeSidebar() {

    sidebar.classList.remove("show");

    sidebarOverlay.classList.remove("show");

}


menuToggle.addEventListener("click", function () {

    if (sidebar.classList.contains("show")) {

        closeSidebar();

    } else {

        openSidebar();

    }

});


sidebarOverlay.addEventListener("click", closeSidebar);


document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {

        closeClassModal();

        closeSidebar();

    }

});


// =====================================
// LOGOUT
// =====================================

document.getElementById("logoutBtn").addEventListener(
    "click",
    function (event) {

        event.preventDefault();

        Swal.fire({

            title: "Are you sure?",

            text: "Do you want to logout from Edu Cortex?",

            icon: "warning",

            showCancelButton: true,

            confirmButtonColor: "#F87800",

            cancelButtonColor: "#001663",

            confirmButtonText: "Yes, Logout",

            cancelButtonText: "Cancel"

        }).then((result) => {

            if (result.isConfirmed) {

                localStorage.removeItem("studentToken");

                localStorage.removeItem("studentData");

                localStorage.removeItem("studentName");

                sessionStorage.removeItem("studentToken");

                sessionStorage.removeItem("studentData");

                sessionStorage.removeItem("studentName");

                window.location.href = "../login.html";

            }

        });

    }
);


// =====================================
// INITIALIZE STUDENT SCHEDULE
// =====================================

if (studentToken) {

    loadStudentClasses();

}
