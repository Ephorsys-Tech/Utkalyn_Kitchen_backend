
import getCustomerPaymentHistoryService from "../../services/customer/get.customer.payment.history.service.js";

const getCustomerPaymentHistoryController = async (req, res, next) => {
    try {
        const result = await getCustomerPaymentHistoryService({
            customerId: req.customer._id,
        });

        return res.status(200).json({
            success: true,
            message: "Payment history fetched successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export default getCustomerPaymentHistoryController;
