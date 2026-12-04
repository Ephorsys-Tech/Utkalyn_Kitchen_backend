
import verifyForgotOtpCustomerService from "../../services/customer/verify.forgot.otp.customer.service.js";

// ======================================
// VERIFY CUSTOMER FORGOT OTP CONTROLLER
// ======================================

const verifyForgotOtpCustomerController = async (req, res, next) => {

    try {

        // ======================================
        // GET REQUEST DATA
        // ======================================

        const { identifier, otp } = req.body;

        // ======================================
        // CALL VERIFICATION SERVICE
        // ======================================

        const result = await verifyForgotOtpCustomerService({
            identifier,
            otp,
        });

        // ======================================
        // RESPONSE
        // ======================================

        return res.status(200).json({
            success: true,
            message: result.message,
            resetToken: result.resetToken,
        });

    } catch (error) {
        next(error);
    }
};

export default verifyForgotOtpCustomerController;
