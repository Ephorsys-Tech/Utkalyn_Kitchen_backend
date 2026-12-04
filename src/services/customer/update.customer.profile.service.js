
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";

// ======================================
// UPDATE CUSTOMER PROFILE SERVICE
// Only basic profile details are editable
// ======================================

const updateCustomerProfileService = async ({
    customerId,
    fullName,
    altPhone,
}) => {
    const customer = await CustomerModel.findById(customerId);

    if (!customer) {
        throw new ApiError(404, "Customer not found.");
    }

    // Update customer name
    if (fullName !== undefined) {
        if (typeof fullName !== "string" || !fullName.trim()) {
            throw new ApiError(400, "Customer name is required.");
        }

        customer.fullName = fullName.trim();
    }

    // Update alternate phone
    if (altPhone !== undefined) {
        customer.altPhone = altPhone?.trim() || null;
    }

    await customer.save();

    return await CustomerModel.findById(customer._id).select(
        "fullName email phone altPhone profileImage address savedAddresses isPhoneVerified isEmailVerified accountStatus createdAt currentSubscription"
    );
};

export default updateCustomerProfileService;
