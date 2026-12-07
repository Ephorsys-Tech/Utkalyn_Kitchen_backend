import mongoose from "mongoose";

import SubscriptionLead from "../../model/subscription.lead.model.js";
import ApiError from "../../utils/ApiError.js";

const getCustomerSubscriptionRequestsService = async (
    customerId
) => {
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
        throw new ApiError(401, "Invalid customer account.");
    }

    const requests = await SubscriptionLead.find({
        customer: customerId,
    })
        .populate("package", "name slug image")
        .populate(
            "paymentId",
            "amount currency status receiptNumber createdAt"
        )
        .sort({ createdAt: -1 })
        .lean();

    return {
        totalRequests: requests.length,
        requests,
    };
};

export default getCustomerSubscriptionRequestsService;