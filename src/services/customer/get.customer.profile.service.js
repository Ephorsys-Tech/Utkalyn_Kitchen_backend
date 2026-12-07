
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";

// ======================================
// GET CUSTOMER PROFILE SERVICE
// ======================================

const getCustomerProfileService = async ({ customerId }) => {
    const customer = await CustomerModel.findById(customerId).select(
        "customerId fullName email phone altPhone profileImage address savedAddresses isPhoneVerified isEmailVerified accountStatus createdAt currentSubscription"
    );

    if (!customer) {
        throw new ApiError(404, "Customer not found.");
    }

    return customer;
};

export default getCustomerProfileService;
