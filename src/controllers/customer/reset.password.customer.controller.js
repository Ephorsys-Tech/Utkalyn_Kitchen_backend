
import resetPasswordCustomerService from "../../services/customer/reset.password.customer.service.js";

// ======================================
// CUSTOMER RESET PASSWORD CONTROLLER
// ======================================

const resetPasswordCustomerController = async (req, res, next) => {

    try {

        // ======================================
        // GET REQUEST DATA
        // ======================================

        const {
            identifier,
            resetToken,
            password,
            confirmPassword,
        } = req.body;

        // ======================================
        // CALL RESET PASSWORD SERVICE
        // ======================================

        const result = await resetPasswordCustomerService({
            identifier,
            resetToken,
            password,
            confirmPassword,
        });

        // ======================================
        // CLEAR CUSTOMER REFRESH TOKEN COOKIE
        // ======================================

        res.clearCookie("customerRefreshToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
        });

        // ======================================
        // RESPONSE
        // ======================================

        return res.status(200).json({
            success: true,
            message: result.message,
        });

    } catch (error) {
        next(error);
    }
};

export default resetPasswordCustomerController;
