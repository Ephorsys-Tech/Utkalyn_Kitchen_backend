
import dotenv from "dotenv";
dotenv.config();

import sendMail from "./src/config/mail/sendMail.js";

const testEmail = async () => {
    try {
        await sendMail(
            process.env.EMAIL_USER,
            "Utkalyn Kitchen - SMTP Test",
            `
                <div style="font-family:Arial;padding:20px">
                    <h2 style="color:#337222">
                        Utkalyn Kitchen
                    </h2>

                    <h3>SMTP Test Successful!</h3>

                    <p>Your Gmail SMTP configuration is working correctly.</p>
                </div>
            `
        );

        console.log("TEST EMAIL SENT SUCCESSFULLY ✅");

    } catch (error) {
        console.error("TEST EMAIL FAILED ❌");
        console.error(error.message);
    }

    process.exit(0);
};

testEmail();
