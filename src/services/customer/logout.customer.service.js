
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";

const logoutCustomerService = async ({ customerId }) => {
    const customer = await CustomerModel.findById(customerId);

    if (!customer) {
        throw new ApiError(404, "Customer not found.");
    }

    // Invalidate all existing customer tokens
    customer.tokenVersion = (customer.tokenVersion || 0) + 1;

    await customer.save({ validateBeforeSave: false });

    return {
        message: "Customer logged out successfully.",
    };
};

export default logoutCustomerService;
