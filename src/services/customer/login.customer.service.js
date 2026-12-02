
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";
import generateAccessToken from "../../utils/generateAccessToken.js";

const loginCustomerService = async ({ identifier, password, req }) => {
    if (!identifier || !password) {
        throw new ApiError(
            400,
            "Email/Phone and Password are Required."
        );
    }

    const loginIdentifier = identifier.trim();

    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        loginIdentifier
    );

    const customer = await CustomerModel.findOne({
        $or: [
            ...(isEmail
                ? [{ email: loginIdentifier.toLowerCase() }]
                : []),
            { phone: loginIdentifier },
        ],
    }).select("+password");

    if (!customer) {
        throw new ApiError(401, "Invalid Email/Phone or Password.");
    }

    if (customer.isBlocked || customer.accountStatus === "blocked") {
        throw new ApiError(403, "Your account has been blocked.");
    }

    if (!customer.isPhoneVerified) {
        throw new ApiError(
            403,
            "Please verify your mobile number first."
        );
    }

    if (!customer.isActive || customer.accountStatus !== "active") {
        throw new ApiError(403, "Your account is not active.");
    }

    const isPasswordCorrect = await customer.comparePassword(password);

    if (!isPasswordCorrect) {
        throw new ApiError(401, "Invalid Email/Phone or Password.");
    }

    const authToken = generateAccessToken(customer);

    customer.lastLogin = new Date();
    customer.lastLoginIP = req.ip;

    await customer.save();

    return {
        customer,
        authToken,
    };
};

export default loginCustomerService;
