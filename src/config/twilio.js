
import twilio from "twilio";

// ======================================
// TWILIO CONFIGURATION
// ======================================

const twilioClient = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
);

// ======================================
// EXPORT TWILIO CLIENT
// ======================================

export default twilioClient;
