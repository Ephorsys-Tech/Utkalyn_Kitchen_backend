
import Payment from "../../model/payment.model.js";
import ApiError from "../../utils/ApiError.js";

const getCustomerPaymentHistoryService = async ({
    customerId,
}) => {
    if (!customerId) {
        throw new ApiError(400, "Customer ID is required.");
    }

    const payments = await Payment.find({
        customerId,
    })
        .select("-paymentSignature")
        .populate({
            path: "subscriptionId",
            select: "packageSnapshot startDate originalEndDate currentEndDate status",
        })
        .sort({
            createdAt: -1,
        })
        .lean();

    return {
        totalPayments: payments.length,

        payments,
    };
};

export default getCustomerPaymentHistoryService;
