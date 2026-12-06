
import crypto from "crypto";
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";

// ======================================
// HASH OTP
// ======================================

const hashOTP = (otp) => {
    const secret = process.env.OTP_SECRET;

    if (!secret) {
        throw new ApiError(500, "OTP configuration is missing.");
    }

    return crypto
        .createHmac("sha256", secret)
        .update(otp)
        .digest("hex");
};

// ======================================
// VERIFY CUSTOMER OTP SERVICE
// ======================================

const verifyCustomerOtpService = async ({ phone, otp }) => {

    // ======================================
    // BASIC VALIDATION
    // ======================================

    if (!phone || !otp) {
        throw new ApiError(400, "Phone number and OTP are required.");
    }

    if (!/^\d{6}$/.test(String(otp))) {
        throw new ApiError(400, "Please enter a valid 6-digit OTP.");
    }

    // ======================================
    // FIND CUSTOMER
    // ======================================

    const customer = await CustomerModel.findOne({
        phone: phone.trim(),
    }).select("+otpHash +otpExpiresAt");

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
    // CHECK OTP EXISTS
    // ======================================

    if (!customer.otpHash || !customer.otpExpiresAt) {
        throw new ApiError(
            400,
            "OTP not found. Please request a new OTP."
        );
    }

    // ======================================
    // CHECK OTP EXPIRY
    // ======================================

    if (customer.otpExpiresAt.getTime() < Date.now()) {

        customer.otpHash = null;
        customer.otpExpiresAt = null;
        customer.otpAttempts = 0;

        await customer.save();

        throw new ApiError(
            400,
            "OTP has expired. Please request a new OTP."
        );
    }

    // ======================================
    // CHECK MAXIMUM ATTEMPTS
    // ======================================

    if (customer.otpAttempts >= 5) {

        customer.otpHash = null;
        customer.otpExpiresAt = null;
        customer.otpAttempts = 0;

        await customer.save();

        throw new ApiError(
            429,
            "Maximum OTP attempts exceeded. Please request a new OTP."
        );
    }

    // ======================================
    // VERIFY OTP HASH
    // ======================================

    const submittedHash = hashOTP(String(otp));

    const storedHashBuffer = Buffer.from(customer.otpHash, "hex");
    const submittedHashBuffer = Buffer.from(submittedHash, "hex");

    const isValid =
        storedHashBuffer.length === submittedHashBuffer.length &&
        crypto.timingSafeEqual(
            storedHashBuffer,
            submittedHashBuffer
        );

    // ======================================
    // INVALID OTP
    // ======================================

    if (!isValid) {

        customer.otpAttempts += 1;

        const remainingAttempts = 5 - customer.otpAttempts;

        await customer.save();

        throw new ApiError(
            400,
            `Invalid OTP. ${remainingAttempts} attempts remaining.`
        );
    }

    // ======================================
    // ACTIVATE CUSTOMER ACCOUNT
    // ======================================

    customer.isPhoneVerified = true;
    customer.verifiedVia = "phone";
    customer.accountStatus = "active";
    customer.isActive = true;

    // ======================================
    // CLEAR OTP DATA AFTER SUCCESS
    // ======================================

    customer.otpHash = null;
    customer.otpExpiresAt = null;
    customer.otpAttempts = 0;
    customer.otpLastSentAt = null;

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
