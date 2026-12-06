
import crypto from "crypto";
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";

// ======================================
// GENERATE SECURE OTP
// ======================================

const generateOTP = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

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
// SEND CUSTOMER OTP USING APITXT
// ======================================

const sendCustomerOtpService = async ({
    phone,
    purpose = "registration",
}) => {

    // ======================================
    // CHECK PURPOSE
    // ======================================

    if (!["registration", "forgot-password"].includes(purpose)) {
        throw new ApiError(400, "Invalid OTP purpose.");
    }

    // ======================================
    // CHECK ENVIRONMENT VARIABLES
    // ======================================

    const apiKey = process.env.APITXT_API_KEY;
    const apiUrl =
        process.env.APITXT_OTP_URL ||
        "https://apitxt.com/api/sendOTP";

    if (!apiKey || !process.env.OTP_SECRET) {
        throw new ApiError(
            500,
            "APITxT OTP configuration is missing."
        );
    }

    // ======================================
    // VALIDATE MOBILE NUMBER
    // ======================================

    const mobile = String(phone || "").replace(/\D/g, "");

    const mobileNumber =
        mobile.startsWith("91") && mobile.length === 12
            ? mobile.slice(2)
            : mobile;

    if (!/^[6-9]\d{9}$/.test(mobileNumber)) {
        throw new ApiError(400, "Invalid Indian mobile number.");
    }

    // ======================================
    // FIND CUSTOMER BASED ON PURPOSE
    // ======================================

    const customerQuery = {
        phone,
        isPhoneVerified: purpose === "registration" ? false : true,
    };

    if (purpose === "forgot-password") {
        customerQuery.isActive = true;
        customerQuery.isBlocked = false;
        customerQuery.accountStatus = "active";
    }

    const customer = await CustomerModel.findOne(
        customerQuery
    ).select("+otpHash +otpExpiresAt");

    if (!customer) {
        throw new ApiError(
            404,
            purpose === "registration"
                ? "Pending customer not found."
                : "Active verified customer not found."
        );
    }

    if (customer.isBlocked) {
        throw new ApiError(403, "Your account is blocked.");
    }

    // ======================================
    // RESEND COOLDOWN - 60 SECONDS
    // ======================================

    if (customer.otpLastSentAt) {
        const elapsed =
            Date.now() - customer.otpLastSentAt.getTime();

        if (elapsed < 60 * 1000) {
            const remaining = Math.ceil(
                (60 * 1000 - elapsed) / 1000
            );

            throw new ApiError(
                429,
                `Please wait ${remaining} seconds before requesting another OTP.`
            );
        }
    }

    // ======================================
    // GENERATE OTP
    // ======================================

    const otp = generateOTP();
    const otpHash = hashOTP(otp);

    // ======================================
    // SAVE OTP HASH
    // VALID FOR 5 MINUTES
    // ======================================

    customer.otpHash = otpHash;
    customer.otpExpiresAt = new Date(
        Date.now() + 5 * 60 * 1000
    );
    customer.otpAttempts = 0;
    customer.otpLastSentAt = new Date();

    await customer.save();

    // ======================================
    // SEND OTP THROUGH APITXT
    // ======================================

    try {
        const params = new URLSearchParams();

        params.append("authkey", apiKey);
        params.append("mobile", mobileNumber);
        params.append("otp", otp);
        params.append("channel", "sms");
        params.append("country", "91");

        const response = await fetch(apiUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
            },
            body: params.toString(),
            signal: AbortSignal.timeout(15000),
        });

        const responseData = await response.json().catch(() => null);

        if (!response.ok || !responseData) {
            throw new Error("APITxT request failed.");
        }

        if (
            responseData.success === false ||
            responseData.status === "FAILED" ||
            responseData.status === "failed"
        ) {
            throw new Error(
                responseData.message ||
                "APITxT rejected the OTP request."
            );
        }

        return {
            status: "pending",
            message: "OTP sent successfully to your mobile number.",
        };

    } catch (error) {

        // ======================================
        // CLEAR OTP IF SENDING FAILS
        // ======================================

        customer.otpHash = null;
        customer.otpExpiresAt = null;
        customer.otpAttempts = 0;
        customer.otpLastSentAt = null;

        await customer.save();

        console.error("APITxT OTP Error:", error.message);

        throw new ApiError(
            502,
            "Unable to send OTP. Please try again later."
        );
    }
};

export default sendCustomerOtpService;
