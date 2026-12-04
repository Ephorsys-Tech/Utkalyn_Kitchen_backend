
import verifyCustomerPaymentService from "../../services/customer/verify.customer.payment.service.js";

// ======================================
// VERIFY CUSTOMER PAYMENT
// ======================================

const verifyCustomerPaymentController = async (req, res, next) => {
    try {
        const result = await verifyCustomerPaymentService(
            req.customer._id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: result.alreadyVerified
                ? "Payment was already verified successfully."
                : "Payment verified and subscription activated successfully.",
            data: result,
        });

    } catch (error) {
        next(error);
    }
};

export default verifyCustomerPaymentController;
