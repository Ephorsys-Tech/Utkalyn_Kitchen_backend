
import updateCustomerProfileService from "../../services/customer/update.customer.profile.service.js";

// ======================================
// UPDATE CUSTOMER PROFILE CONTROLLER
// ======================================

const updateCustomerProfileController = async (req, res, next) => {
    try {
        const { fullName, altPhone, address } = req.body;

        // Customers cannot modify their registered address here.
        if (address !== undefined) {
            return res.status(403).json({
                success: false,
                message: "Registered address cannot be updated from profile.",
            });
        }

        const customer = await updateCustomerProfileService({
            customerId: req.customer._id,
            fullName,
            altPhone,
        });

        return res.status(200).json({
            success: true,
            message: "Customer profile updated successfully.",
            customer,
        });
    } catch (error) {
        next(error);
    }
};

export default updateCustomerProfileController;
