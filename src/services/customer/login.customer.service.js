
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";
import generateAccessToken from "../../utils/generateAccessToken.js";
import generateRefreshToken from "../../utils/generateRefreshToken.js";

// ======================================
// CUSTOMER LOGIN SERVICE
// ======================================

const loginCustomerService = async ({ identifier, password, req }) => {

    // ======================================
    // CHECK REQUIRED FIELDS
    // ======================================

    if (!identifier || !password) {
        throw new ApiError(400, "Email/Phone and Password are Required.");
    }

    // ======================================
    // FIND CUSTOMER
    // ======================================

    const loginIdentifier = identifier.trim();

    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginIdentifier);

    const customer = await CustomerModel.findOne({
        $or: [
            ...(isEmail
                ? [{ email: loginIdentifier.toLowerCase() }]
                : []),
            { phone: loginIdentifier },
        ],
    }).select("+password +refreshToken");

    if (!customer) {
        throw new ApiError(401, "Invalid Email/Phone or Password.");
    }

    // ======================================
    // CHECK ACCOUNT STATUS
    // ======================================

    if (customer.isBlocked || customer.accountStatus === "blocked") {
        throw new ApiError(403, "Your account has been blocked.");
    }

    if (!customer.isPhoneVerified) {
        throw new ApiError(403, "Please verify your mobile number first.");
    }

    if (!customer.isActive || customer.accountStatus !== "active") {
        throw new ApiError(403, "Your account is not active.");
    }

    // ======================================
    // COMPARE PASSWORD
    // ======================================

    const isPasswordCorrect = await customer.comparePassword(password);

    if (!isPasswordCorrect) {
        throw new ApiError(401, "Invalid Email/Phone or Password.");
    }

    // ======================================
    // GENERATE TOKENS
    // ======================================

    const accessToken = generateAccessToken(customer);
    const refreshToken = generateRefreshToken(customer);

    // ======================================
    // SAVE REFRESH TOKEN
    // ======================================

    customer.refreshToken = refreshToken;

    // ======================================
    // UPDATE LOGIN INFORMATION
    // ======================================

    customer.lastLogin = new Date();
    customer.lastLoginIP = req.ip;

    await customer.save();

    // ======================================
    // RETURN DATA
    // ======================================

    return {
        customer,
        accessToken,
        refreshToken,
    };
};

export default loginCustomerService;
