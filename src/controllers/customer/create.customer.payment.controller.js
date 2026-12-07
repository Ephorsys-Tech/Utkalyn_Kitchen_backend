import createCustomerPaymentService from "../../services/customer/create.customer.payment.service.js";

import createCustomerSubscriptionRequestPaymentService from "../../services/customer/create.customer.subscription.request.payment.service.js";

const createCustomerPaymentController = async (req, res, next) => {
    try {
        const result = req.body?.subscriptionRequestId
            ? await createCustomerSubscriptionRequestPaymentService(
                req.customer._id,
                req.body
            )
            : await createCustomerPaymentService(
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