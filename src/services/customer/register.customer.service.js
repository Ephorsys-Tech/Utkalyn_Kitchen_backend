
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";
import sendCustomerOtpService from "./send.customer.otp.service.js";

// ======================================
// CUSTOMER REGISTRATION SERVICE
// ======================================

const registerCustomerService = async ({
    fullName,
    email,
    phone,
    altPhone,
    password,
    address,
}) => {

    // ======================================
    // CHECK EXISTING CUSTOMER
    // ======================================

    const existingCustomer = await CustomerModel.findOne({
        $or: [
            { email: email.toLowerCase().trim() },
            { phone: phone.trim() },
        ],
    });

    if (existingCustomer) {

        if (existingCustomer.email === email.toLowerCase().trim()) {
            throw new ApiError(409, "Customer already exists with this email.");
        }

        if (existingCustomer.phone === phone.trim()) {
            throw new ApiError(409, "Customer already exists with this phone number.");
        }
    }

    // ======================================
    // CREATE CUSTOMER
    // ======================================

    const customer = await CustomerModel.create({
        fullName,
        email,
        phone,
        altPhone,
        password,
        address,

        isPhoneVerified: false,
        isEmailVerified: false,
        accountStatus: "pending",
        isActive: false,
        isBlocked: false,
    });

    // ======================================
    // SEND MOBILE OTP USING TWILIO
    // ======================================

    try {

        await sendCustomerOtpService({
            phone: customer.phone,
        });

    } catch (error) {

        // Remove pending customer if OTP sending fails
        await CustomerModel.findByIdAndDelete(customer._id);

        throw error;
    }

    // ======================================
    // RETURN RESPONSE
    // ======================================

    return {
        customer: {
            id: customer._id,
            fullName: customer.fullName,
            email: customer.email,
            phone: customer.phone,
            accountStatus: customer.accountStatus,
            isPhoneVerified: customer.isPhoneVerified,
        },

        message: "Registration successful. OTP sent to your mobile number.",
    };
};

export default registerCustomerService;
