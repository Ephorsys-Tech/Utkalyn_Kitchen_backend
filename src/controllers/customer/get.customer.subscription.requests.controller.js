import getCustomerSubscriptionRequestsService from
    "../../services/customer/get.customer.subscription.requests.service.js";

const getCustomerSubscriptionRequestsController = async (
    req,
    res,
    next
) => {
    try {
        const customerId = req.customer?._id;

        const result =
            await getCustomerSubscriptionRequestsService(customerId);

        return res.status(200).json({
            success: true,
            message: "Subscription requests fetched successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export default getCustomerSubscriptionRequestsController;