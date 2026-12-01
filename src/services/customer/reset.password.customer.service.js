
import crypto from "crypto";
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";

// ======================================
// CUSTOMER RESET PASSWORD SERVICE
// ======================================

const resetPasswordCustomerService = async ({
    identifier,
    resetToken,
    password,
    confirmPassword,
}) => {

    // ======================================
    // CHECK REQUIRED FIELDS
    // ======================================

    if (!identifier || !resetToken || !password || !confirmPassword) {
        throw new ApiError(400, "All Fields are Required.");
    }

    // ======================================
    // VALIDATE PASSWORD
    // ======================================

    if (password.length < 8) {
        throw new ApiError(400, "Password must contain at least 8 characters.");
    }

    if (password !== confirmPassword) {
        throw new ApiError(400, "Passwords do not match.");
    }

    // ======================================
    // HASH RESET TOKEN
    // ======================================

    const resetTokenHash = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

    // ======================================
    // FIND CUSTOMER WITH VALID RESET TOKEN
    // ======================================

    const value = identifier.trim();

    const customer = await CustomerModel.findOne({
        $or: [
            { email: value.toLowerCase() },
            { phone: value },
        ],
        passwordResetTokenHash: resetTokenHash,
        passwordResetTokenExpire: { $gt: new Date() },
    }).select("+passwordResetTokenHash +passwordResetTokenExpire");

    if (!customer) {
        throw new ApiError(400, "Invalid or expired password reset session.");
    }

    // ======================================
    // UPDATE PASSWORD
    // ======================================

    customer.password = password;
    customer.passwordChangedAt = new Date();

    // ======================================
    // CLEAR RESET TOKEN
    // ======================================

    customer.passwordResetTokenHash = null;
    customer.passwordResetTokenExpire = null;

    // ======================================
    // INVALIDATE EXISTING SESSIONS
    // ======================================

    customer.tokenVersion += 1;
    customer.refreshToken = null;

    await customer.save();

    // ======================================
    // RETURN RESPONSE
    // ======================================

    return {
        message: "Password reset successfully. Please login with your new password.",
    };
};

export default resetPasswordCustomerService;
