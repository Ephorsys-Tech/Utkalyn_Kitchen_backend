
import mongoose from "mongoose";
import CustomerModel from "../../model/customer.model.js";
import Payment from "../../model/payment.model.js";
import Subscription from "../../model/subscription.model.js";


const getAdminCustomerDetailsService = async (customerId) => {
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
        const error = new Error("Invalid customer ID.");
        error.statusCode = 400;
        throw error;
    }

    const customer = await CustomerModel.findById(customerId)
        .select(
            "-password -passwordResetTokenHash -passwordResetTokenExpire -tokenVersion"
        )
        .lean();

    if (!customer) {
        const error = new Error("Customer not found.");
        error.statusCode = 404;
        throw error;
    }

    const [subscriptions, payments] = await Promise.all([
        Subscription.find({ customerId })
            .sort({ createdAt: -1 })
            .select("-__v")
            .lean(),

        Payment.find({ customerId })
            .sort({ createdAt: -1 })
            .select("-paymentSignature -__v")
            .lean(),
    ]);

    return {
        customer,
        subscriptionHistory: subscriptions,
        paymentHistory: payments,
    };
};

export default getAdminCustomerDetailsService;
