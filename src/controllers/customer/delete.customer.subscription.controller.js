
import deleteCustomerSubscriptionService from "../../services/customer/delete.customer.subscription.service.js";

const deleteCustomerSubscriptionController = async (
    req,
    res,
    next
) => {
    try {
        const { subscriptionId } = req.params;

        if (!subscriptionId) {
            return res.status(400).json({
                success: false,
                message: "Subscription ID is required.",
            });
        }

        const result = await deleteCustomerSubscriptionService(
            req.customer._id,
            subscriptionId
        );

        return res.status(200).json({
            success: true,
            message: "Subscription deleted successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export default deleteCustomerSubscriptionController;
