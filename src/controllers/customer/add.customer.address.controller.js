
import addCustomerAddressService from "../../services/customer/add.customer.address.service.js";

// ======================================
// ADD CUSTOMER ADDRESS CONTROLLER
// ======================================

const addCustomerAddressController = async (req, res, next) => {
    try {
        const customer = await addCustomerAddressService({
            customerId: req.customer._id,
            addressData: req.body,
        });

        return res.status(201).json({
            success: true,
            message: "New address added successfully.",
            customer,
        });
    } catch (error) {
        next(error);
    }
};

export default addCustomerAddressController;
