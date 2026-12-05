
import mongoose from "mongoose";

import Subscription from "../../model/subscription.model.js";
import Payment from "../../model/payment.model.js";
import razorpay from "../../config/razorpay.js";
import ApiError from "../../utils/ApiError.js";

const deleteCustomerSubscriptionService = async (
    customerId,
    subscriptionId
) => {
    if (
        !mongoose.Types.ObjectId.isValid(customerId) ||
        !mongoose.Types.ObjectId.isValid(subscriptionId)
    ) {
        throw new ApiError(400, "Invalid customer or subscription ID.");
    }

    const subscription = await Subscription.findOne({
        _id: subscriptionId,
        customerId,
    });

    if (!subscription) {
        throw new ApiError(404, "Subscription not found.");
    }

    if (
        subscription.status !== "pending" ||
        subscription.paymentStatus !== "pending"
    ) {
        throw new ApiError(
            400,
            "Only unpaid pending subscriptions can be deleted."
        );
    }

    // Find all payment records linked to this subscription.
    const payments = await Payment.find({
        subscriptionId: subscription._id,
        customerId,
    });

    for (const payment of payments) {
        if (payment.status === "paid") {
            throw new ApiError(
                409,
                "Payment is already completed. Subscription cannot be deleted."
            );
        }

        if (payment.razorpayOrderId) {
            let order;

            try {
                order = await razorpay.orders.fetch(
                    payment.razorpayOrderId
                );
            } catch (error) {
                throw new ApiError(
                    502,
                    "Unable to verify payment status. Please try again."
                );
            }

            if (order.status === "paid") {
                throw new ApiError(
                    409,
                    "Payment is already completed with Razorpay. Subscription cannot be deleted."
                );
            }
        }
    }

    await Subscription.deleteOne({
        _id: subscription._id,
        customerId,
        status: "pending",
        paymentStatus: "pending",
    });

    // Delete only unpaid payment records belonging to this subscription.
    await Payment.deleteMany({
        subscriptionId: subscription._id,
        customerId,
        status: { $in: ["created", "pending", "failed"] },
    });

    return {
        subscriptionId: subscription._id,
        message: "Unpaid subscription deleted successfully.",
    };
};

export default deleteCustomerSubscriptionService;
