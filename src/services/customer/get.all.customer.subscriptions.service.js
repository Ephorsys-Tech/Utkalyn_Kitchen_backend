
import mongoose from "mongoose";
import Subscription from "../../model/subscription.model.js";
import ApiError from "../../utils/ApiError.js";

const getAllCustomerSubscriptionsService = async ({ customerId }) => {
    try {
        // Validate authenticated customer ID
        if (!customerId || !mongoose.isValidObjectId(customerId)) {
            throw new ApiError(400, "Invalid customer ID.");
        }

        // Fetch ONLY subscriptions belonging to this customer
        const subscriptions = await Subscription.find({
            customerId: new mongoose.Types.ObjectId(customerId),
        })
            .populate("packageId", "name slug planType mealPreference")
            .populate("paymentId", "amount currency status paidAt")
            .sort({ createdAt: -1 })
            .lean();

        return {
            totalSubscriptions: subscriptions.length,
            subscriptions,
        };

    } catch (error) {
        throw error;
    }
};

export default getAllCustomerSubscriptionsService;
