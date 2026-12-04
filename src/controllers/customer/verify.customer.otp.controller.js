
import verifyCustomerOtpService from "../../services/customer/verify.customer.otp.service.js";

// ======================================
// VERIFY CUSTOMER OTP CONTROLLER
// ======================================

const verifyCustomerOtpController = async (req, res, next) => {

    try {

        // ======================================
        // GET REQUEST DATA
        // ======================================

        const { phone, otp } = req.body;

        // ======================================
        // BASIC VALIDATION
        // ======================================

        if (!phone || !otp) {
            return res.status(400).json({
                success: false,
                message: "Phone number and OTP are required.",
            });
        }

        // ======================================
        // CALL VERIFICATION SERVICE
        // ======================================

        const result = await verifyCustomerOtpService({
            phone,
            otp,
        });

        // ======================================
        // RESPONSE
        // ======================================

        return res.status(200).json({
            success: true,
            message: "Mobile number verified successfully. Your account is now active.",
            customer: result.customer,
        });

    } catch (error) {

        next(error);

    }
};

export default verifyCustomerOtpController;
