
import dotenv from "dotenv";
dotenv.config();

import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,

    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

// Verify SMTP connection
transporter.verify((error, success) => {
    if (error) {
        console.error("GMAIL SMTP CONNECTION FAILED ❌");
        console.error(error.message);
    } else {
        console.log("GMAIL SMTP CONNECTED SUCCESSFULLY ✅");
    }
});

export default transporter;
