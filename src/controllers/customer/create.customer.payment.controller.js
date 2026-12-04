
import createCustomerPaymentService from "../../services/customer/create.customer.payment.service.js";

// ======================================
// CREATE CUSTOMER PAYMENT
// ======================================

const createCustomerPaymentController = async (req, res, next) => {
    try {
        const { subscriptionId } = req.body;

        if (!subscriptionId) {
            return res.status(400).json({
                success: false,
                message: "Subscription ID is required.",
            });
        }

        const result = await createCustomerPaymentService(
            req.customer._id,
            subscriptionId
        );

        return res.status(200).json({
            success: true,
            message: "Payment order created successfully.",
            data: result,
        });

    } catch (error) {
        next(error);
    }
};

export default createCustomerPaymentController;
