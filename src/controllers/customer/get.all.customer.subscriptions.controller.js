import getAllCustomerSubscriptionsService from "../../services/customer/get.all.customer.subscriptions.service.js";

const getAllCustomerSubscriptionsController = async (req, res, next) => {
    try {
        if (!req.customer?._id) {
            return res.status(401).json({
                success: false,
                message: "Customer authentication required.",
            });
        }

        const result = await getAllCustomerSubscriptionsService({
            customerId: req.customer._id,
        });

        return res.status(200).json({
            success: true,
            message: "Customer subscriptions fetched successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export default getAllCustomerSubscriptionsController;