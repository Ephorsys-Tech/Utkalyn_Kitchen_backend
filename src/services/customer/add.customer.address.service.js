
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";

// ======================================
// ADD CUSTOMER ADDRESS SERVICE
// ======================================

const addCustomerAddressService = async ({
    customerId,
    addressData,
}) => {
    const customer = await CustomerModel.findById(customerId);

    if (!customer) {
        throw new ApiError(404, "Customer not found.");
    }

    if (!addressData || typeof addressData !== "object" || Array.isArray(addressData)) {
        throw new ApiError(400, "Please provide valid address details.");
    }

    const {
        label,
        houseNo,
        street,
        landmark,
        city,
        state,
        pincode,
        instructions,
    } = addressData;

    if (
        !houseNo?.trim() ||
        !street?.trim() ||
        !city?.trim() ||
        !state?.trim() ||
        !/^\d{6}$/.test(pincode || "")
    ) {
        throw new ApiError(400, "Please provide all required valid address details.");
    }

    if (label && !["Home", "Work", "Other"].includes(label)) {
        throw new ApiError(400, "Invalid address type.");
    }

    if ((customer.savedAddresses?.length || 0) >= 10) {
        throw new ApiError(400, "You can save a maximum of 10 additional addresses.");
    }

    customer.savedAddresses.push({
        label: label || "Other",
        houseNo: houseNo.trim(),
        street: street.trim(),
        landmark: landmark?.trim() || "",
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        instructions: instructions?.trim() || "",
    });

    await customer.save();

    return await CustomerModel.findById(customerId).select(
        "fullName email phone altPhone profileImage address savedAddresses isPhoneVerified isEmailVerified accountStatus createdAt currentSubscription"
    );
};

export default addCustomerAddressService;
