
import CustomerModel from "../../model/customer.model.js";
import Counter from "../../model/counter.model.js";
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
    // NORMALIZE CUSTOMER DETAILS
    // ======================================

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedPhone = phone.trim();

    // ======================================
    // CHECK EXISTING CUSTOMER
    // ======================================

    const existingCustomer = await CustomerModel.findOne({
        $or: [
            { email: normalizedEmail },
            { phone: normalizedPhone },
        ],
    });

    if (existingCustomer) {
        if (existingCustomer.email === normalizedEmail) {
            throw new ApiError(
                409,
                "Customer already exists with this email."
            );
        }

        if (existingCustomer.phone === normalizedPhone) {
            throw new ApiError(
                409,
                "Customer already exists with this phone number."
            );
        }
    }

    // ======================================
    // GENERATE UNIQUE CUSTOMER ID
    // ======================================

    const counter = await Counter.findOneAndUpdate(
        { _id: "customerId" },
        { $inc: { seq: 1 } },
        {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
        }
    );

    const customerId = `UTK-${String(counter.seq).padStart(6, "0")}`;

    // ======================================
    // CREATE CUSTOMER
    // ======================================

    const customer = await CustomerModel.create({
        customerId,
        fullName,
        email: normalizedEmail,
        phone: normalizedPhone,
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
    // SEND MOBILE OTP USING APITXT
    // ======================================

    await sendCustomerOtpService({
        phone: customer.phone,
        purpose: "registration",
    });

    // ======================================
    // RETURN RESPONSE
    // ======================================

    return {
        customer: {
            id: customer._id,
            customerId: customer.customerId,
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
