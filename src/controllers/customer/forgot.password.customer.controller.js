
import forgotPasswordCustomerService from "../../services/customer/forgot.password.customer.service.js";

// ======================================
// CUSTOMER FORGOT PASSWORD CONTROLLER
// ======================================

const forgotPasswordCustomerController = async (req, res, next) => {

    try {

        // ======================================
        // GET CUSTOMER IDENTIFIER
        // ======================================

        const { identifier } = req.body;

        // ======================================
        // CALL FORGOT PASSWORD SERVICE
        // ======================================

        const result = await forgotPasswordCustomerService({
            identifier,
        });

        // ======================================
        // RESPONSE
        // ======================================

        return res.status(200).json({
            success: true,
            message: result.message,
            phone: result.phone,
        });

    } catch (error) {
        next(error);
    }
};

export default forgotPasswordCustomerController;
