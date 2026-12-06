
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";
import sendCustomerOtpService from "./send.customer.otp.service.js";

// ======================================
// CUSTOMER FORGOT PASSWORD SERVICE
// ======================================

const forgotPasswordCustomerService = async ({ identifier }) => {

    // ======================================
    // CHECK REQUIRED FIELD
    // ======================================

    if (!identifier) {
        throw new ApiError(
            400,
            "Email or Phone Number is Required."
        );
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
    // CHECK ACCOUNT STATUS
    // ======================================

    if (customer.isBlocked || customer.accountStatus === "blocked") {
        throw new ApiError(403, "Your account is blocked.");
    }

    if (!customer.isPhoneVerified) {
        throw new ApiError(
            403,
            "Your mobile number is not verified."
        );
    }

    if (!customer.isActive || customer.accountStatus !== "active") {
        throw new ApiError(403, "Your account is not active.");
    }

    // ======================================
    // SEND OTP TO REGISTERED PHONE
    // ======================================

    await sendCustomerOtpService({
        phone: customer.phone,
        purpose: "forgot-password",
    });

    // ======================================
    // RETURN RESPONSE
    // ======================================

    return {
        phone: customer.phone,
        message: "Password reset OTP sent to your registered mobile number.",
    };
};

export default forgotPasswordCustomerService;
