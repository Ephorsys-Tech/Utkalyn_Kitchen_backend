
import getCustomerProfileService from "../../services/customer/get.customer.profile.service.js";

// ======================================
// GET CUSTOMER PROFILE CONTROLLER
// ======================================

const getCustomerProfileController = async (req, res, next) => {

    try {

        const customer = await getCustomerProfileService({
            customerId: req.customer._id,
        });

        return res.status(200).json({
            success: true,
            message: "Customer profile fetched successfully.",
            customer,
        });

    } catch (error) {

        next(error);

    }
};

export default getCustomerProfileController;
