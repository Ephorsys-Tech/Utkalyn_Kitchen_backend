
import createCustomerPaymentService from "../../services/customer/create.customer.payment.service.js";

const createCustomerPaymentController = async (req, res, next) => {
    try {
        const result = await createCustomerPaymentService(
            req.customer._id,
            req.body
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
