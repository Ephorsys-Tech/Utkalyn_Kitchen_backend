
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
// VERIFY CUSTOMER FORGOT OTP SERVICE
// ======================================

const verifyForgotOtpCustomerService = async ({ identifier, otp }) => {

    // ======================================
    // VALIDATE REQUIRED FIELDS
    // ======================================

    if (!identifier || !otp) {
        throw new ApiError(400, "Email/Phone and OTP are required.");
    }

    if (!/^\d{6}$/.test(String(otp))) {
        throw new ApiError(400, "Please enter a valid 6-digit OTP.");
    }

    // ======================================
    // FIND CUSTOMER
    // ======================================

    const value = identifier.trim();

    const isEmail = value.includes("@");

    const customer = await CustomerModel.findOne({
        $or: [
            { email: value.toLowerCase() },
            { phone: value },
        ],
    }).select("+otpHash +otpExpiresAt");

    if (!customer) {
        throw new ApiError(404, "Customer account not found.");
    }

    // ======================================
    // CHECK CUSTOMER STATUS
    // ======================================

    if (
        customer.isBlocked ||
        customer.accountStatus !== "active" ||
        !customer.isActive
    ) {
        throw new ApiError(403, "Your account is not active.");
    }

    if (!customer.isPhoneVerified) {
        throw new ApiError(403, "Your mobile number is not verified.");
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
        customer.otpLastSentAt = null;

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
        customer.otpLastSentAt = null;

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
    // GENERATE TEMPORARY RESET TOKEN
    // ======================================

    const resetToken = crypto.randomBytes(32).toString("hex");

    const resetTokenHash = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

    // ======================================
    // SAVE PASSWORD RESET TOKEN
    // ======================================

    customer.passwordResetTokenHash = resetTokenHash;

    // Token valid for 10 minutes
    customer.passwordResetTokenExpire = new Date(
        Date.now() + 10 * 60 * 1000
    );

    // ======================================
    // CLEAR OTP DATA
    // ======================================

    customer.otpHash = null;
    customer.otpExpiresAt = null;
    customer.otpAttempts = 0;
    customer.otpLastSentAt = null;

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
