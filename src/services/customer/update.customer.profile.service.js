
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";

// ======================================
// UPDATE CUSTOMER PROFILE SERVICE
// ======================================

const updateCustomerProfileService = async ({
    customerId,
    fullName,
    altPhone,
    address,
}) => {

    // ======================================
    // FIND CUSTOMER
    // ======================================

    const customer = await CustomerModel.findById(customerId);

    if (!customer) {
        throw new ApiError(404, "Customer not found.");
    }

    // ======================================
    // UPDATE BASIC DETAILS
    // ======================================

    if (fullName !== undefined) {
        if (!fullName.trim()) {
            throw new ApiError(400, "Customer name is required.");
        }

        customer.fullName = fullName.trim();
    }

    if (altPhone !== undefined) {
        customer.altPhone = altPhone?.trim() || null;
    }

    // ======================================
    // UPDATE ADDRESS
    // ======================================

    if (address !== undefined) {

        if (!address || typeof address !== "object" || Array.isArray(address)) {
            throw new ApiError(400, "Please provide a valid address.");
        }

        const allowedAddressFields = [
            "houseNo",
            "street",
            "landmark",
            "city",
            "state",
            "pincode",
            "addressType",
            "instructions",
        ];

        for (const field of allowedAddressFields) {
            if (address[field] !== undefined) {
                customer.address[field] = address[field];
            }
        }

        const requiredAddressFields = [
            "houseNo",
            "street",
            "city",
            "state",
            "pincode",
        ];

        for (const field of requiredAddressFields) {
            if (!customer.address[field]?.trim()) {
                throw new ApiError(400, `${field} is required.`);
            }
        }
    }

    // ======================================
    // SAVE CUSTOMER
    // ======================================

    await customer.save();

    // ======================================
    // RETURN UPDATED PROFILE
    // ======================================

    return await CustomerModel.findById(customer._id).select(
        "fullName email phone altPhone profileImage address isPhoneVerified isEmailVerified accountStatus createdAt currentSubscription"
    );
};

export default updateCustomerProfileService;
