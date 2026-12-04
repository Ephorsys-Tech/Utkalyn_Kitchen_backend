
import skipCustomerSubscriptionService from "../../services/customer/skip.customer.subscription.service.js";

const skipCustomerSubscriptionController = async (req, res, next) => {
    try {
        const { subscriptionId } = req.params;
        const { dates } = req.body;

        const result = await skipCustomerSubscriptionService({
            customerId: req.customer._id,
            subscriptionId,
            dates,
        });

        return res.status(200).json({
            success: true,
            message: result.message,
            data: {
                subscription: result.subscription,
                summary: result.summary,
            },
        });
    } catch (error) {
        next(error);
    }
};

export default skipCustomerSubscriptionController;
