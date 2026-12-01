
import twilioClient from "../../config/twilio.js";
import ApiError from "../../utils/ApiError.js";

// ======================================
// SEND CUSTOMER OTP SERVICE
// ======================================

const sendCustomerOtpService = async ({ phone }) => {

    // ======================================
    // SEND OTP USING TWILIO VERIFY
    // ======================================

    const verification = await twilioClient.verify.v2
        .services(process.env.TWILIO_VERIFY_SERVICE_SID)
        .verifications.create({
            to: phone,
            channel: "sms",
        });

    // ======================================
    // CHECK VERIFICATION STATUS
    // ======================================

    if (verification.status !== "pending") {
        throw new ApiError(500, "Unable to send OTP.");
    }

    // ======================================
    // RETURN RESPONSE
    // ======================================

    return {
        status: verification.status,
        message: "OTP sent successfully to your mobile number.",
    };
};

export default sendCustomerOtpService;
