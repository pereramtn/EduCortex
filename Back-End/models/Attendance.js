import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
    {
        grade: {
            type: String,
            required: true
        },

        subject: {
            type: String,
            required: true
        },

        attendanceDate: {
            type: Date,
            required: true
        },

        classTime: {
            type: String,
            default: ""
        },

        records: [
            {
                student: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Student",
                    required: true
                },

                status: {
                    type: String,
                    enum: ["Present", "Absent"],
                    required: true
                }
            }
        ]
    },
    {
        timestamps: true
    }
);

// Prevent duplicate attendance for the same grade,
// subject and date.
attendanceSchema.index(
    {
        grade: 1,
        subject: 1,
        attendanceDate: 1
    },
    {
        unique: true
    }
);

const Attendance = mongoose.model("Attendance", attendanceSchema);

export default Attendance;