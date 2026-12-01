
import crypto from "crypto";
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";
import twilioClient from "../../config/twilio.js";

// ======================================
// VERIFY CUSTOMER FORGOT OTP SERVICE
// ======================================

const verifyForgotOtpCustomerService = async ({ identifier, otp }) => {

    // ======================================
    // CHECK REQUIRED FIELDS
    // ======================================

    if (!identifier || !otp) {
        throw new ApiError(400, "Email/Phone and OTP are Required.");
    }

    if (!/^\d{6}$/.test(otp)) {
        throw new ApiError(400, "Please enter a valid 6-digit OTP.");
    }

    // ======================================
    // FIND CUSTOMER
    // ======================================

    const value = identifier.trim();

    const customer = await CustomerModel.findOne({
        $or: [
            { email: value.toLowerCase() },
            { phone: value },
        ],
    });

    if (!customer) {
        throw new ApiError(404, "Customer account not found.");
    }

    // ======================================
    // CHECK CUSTOMER STATUS
    // ======================================

    if (customer.isBlocked || customer.accountStatus !== "active" || !customer.isActive) {
        throw new ApiError(403, "Your account is not active.");
    }

    if (!customer.isPhoneVerified) {
        throw new ApiError(403, "Your mobile number is not verified.");
    }

    // ======================================
    // VERIFY OTP USING TWILIO
    // ======================================

    const verificationCheck = await twilioClient.verify.v2
        .services(process.env.TWILIO_VERIFY_SERVICE_SID)
        .verificationChecks.create({
            to: customer.phone,
            code: otp,
        });

    if (verificationCheck.status !== "approved") {
        throw new ApiError(400, "Invalid or expired OTP.");
    }

    // ======================================
    // GENERATE TEMPORARY RESET TOKEN
    // ======================================

    const resetToken = crypto.randomBytes(32).toString("hex");

    const resetTokenHash = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

    // ======================================
    // SAVE RESET TOKEN
    // ======================================

    customer.passwordResetTokenHash = resetTokenHash;

    // Token valid for 10 minutes
    customer.passwordResetTokenExpire = new Date(
        Date.now() + 10 * 60 * 1000
    );

    await customer.save();

    // ======================================
    // RETURN DATA
    // ======================================

    return {
        resetToken,
        message: "OTP verified successfully. You can now reset your password.",
    };
};

export default verifyForgotOtpCustomerService;
