import createCustomerSubscriptionService from "../../services/customer/create.customer.subscription.service.js";

// ======================================
// CREATE CUSTOMER SUBSCRIPTION
// ======================================

const createCustomerSubscriptionController = async (req, res, next) => {
    try {
        const subscription = await createCustomerSubscriptionService(
            req.customer._id,
            req.body
        );

        return res.status(201).json({
            success: true,
            message: "Subscription created successfully. Please continue to payment.",
            data: {
                subscription,
            },
        });

    } catch (error) {
        next(error);
    }
};

export default createCustomerSubscriptionController;