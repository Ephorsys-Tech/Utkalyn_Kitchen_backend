import createSubscriptionRequestService from
    "../../services/customer/create.subscription.request.service.js";

const createSubscriptionRequestController = async (
    req,
    res,
    next
) => {
    try {
        const customerId = req.customer?._id;

        const lead = await createSubscriptionRequestService(
            customerId,
            req.body
        );

        return res.status(201).json({
            success: true,
            message:
                "Your subscription request has been submitted successfully. Our team will contact you shortly.",
            data: lead,
        });
    } catch (error) {
        next(error);
    }
};

export default createSubscriptionRequestController;