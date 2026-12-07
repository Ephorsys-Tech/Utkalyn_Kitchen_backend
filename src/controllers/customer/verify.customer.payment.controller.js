import Payment from "../../model/payment.model.js";

import verifyCustomerPaymentService from "../../services/customer/verify.customer.payment.service.js";

import verifyCustomerSubscriptionRequestPaymentService from "../../services/customer/verify.customer.subscription.request.payment.service.js";

const verifyCustomerPaymentController = async (req, res, next) => {
    try {
        const orderId = req.body?.razorpay_order_id;

        const requestPayment = orderId
            ? await Payment.findOne({
                customerId: req.customer._id,
                razorpayOrderId: orderId,
                subscriptionRequestId: { $ne: null },
            }).select("_id")
            : null;

        const result = requestPayment
            ? await verifyCustomerSubscriptionRequestPaymentService(
                req.customer._id,
                req.body
            )
            : await verifyCustomerPaymentService(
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