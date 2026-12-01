
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";
import twilioClient from "../../config/twilio.js";

// ======================================
// VERIFY CUSTOMER OTP SERVICE
// ======================================

const verifyCustomerOtpService = async ({ phone, otp }) => {

    // ======================================
    // FIND CUSTOMER
    // ======================================

    const customer = await CustomerModel.findOne({
        phone: phone.trim(),
    });

    if (!customer) {
        throw new ApiError(404, "Customer not found.");
    }

    // ======================================
    // CHECK CUSTOMER STATUS
    // ======================================

    if (customer.isPhoneVerified) {
        throw new ApiError(400, "Phone number is already verified.");
    }

    if (customer.isBlocked) {
        throw new ApiError(403, "Your account is blocked.");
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

    // ======================================
    // CHECK OTP STATUS
    // ======================================

    if (verificationCheck.status !== "approved") {
        throw new ApiError(400, "Invalid or expired OTP.");
    }

    // ======================================
    // ACTIVATE CUSTOMER ACCOUNT
    // ======================================

    customer.isPhoneVerified = true;
    customer.verifiedVia = "phone";
    customer.accountStatus = "active";
    customer.isActive = true;

    await customer.save();

    // ======================================
    // RETURN CUSTOMER DATA
    // ======================================

    return {
        customer: {
            id: customer._id,
            fullName: customer.fullName,
            email: customer.email,
            phone: customer.phone,
            isPhoneVerified: customer.isPhoneVerified,
            accountStatus: customer.accountStatus,
        },
    };
};

export default verifyCustomerOtpService;
