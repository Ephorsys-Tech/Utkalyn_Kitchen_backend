
import registerCustomerService from "../../services/customer/register.customer.service.js";

// ======================================
// CUSTOMER REGISTRATION CONTROLLER
// ======================================

const registerCustomerController = async (req, res, next) => {

    try {

        // ======================================
        // GET CUSTOMER DETAILS
        // ======================================

        const {
            fullName,
            email,
            phone,
            altPhone,
            password,
            address,
        } = req.body;

        // ======================================
        // CALL REGISTRATION SERVICE
        // ======================================

        const result = await registerCustomerService({
            fullName,
            email,
            phone,
            altPhone,
            password,
            address,
        });

        // ======================================
        // RESPONSE
        // ======================================

        return res.status(201).json({
            success: true,
            message: result.message,
            customer: result.customer,
        });

    } catch (error) {

        next(error);

    }
};

export default registerCustomerController;
