
import mongoose from "mongoose";

import razorpay from "../../config/razorpay.js";
import Payment from "../../model/payment.model.js";
import Subscription from "../../model/subscription.model.js";
import ApiError from "../../utils/ApiError.js";

// ======================================
// CREATE CUSTOMER PAYMENT ORDER
// ======================================

const createCustomerPaymentService = async (
    customerId,
    subscriptionId
) => {
    // ======================================
    // VALIDATE IDS
    // ======================================

    if (
        !mongoose.Types.ObjectId.isValid(customerId) ||
        !mongoose.Types.ObjectId.isValid(subscriptionId)
    ) {
        throw new ApiError(400, "Invalid customer or subscription.");
    }

    // ======================================
    // FETCH CUSTOMER SUBSCRIPTION
    // ======================================

    const subscription = await Subscription.findOne({
        _id: subscriptionId,
        customerId,
    });

    if (!subscription) {
        throw new ApiError(404, "Subscription not found.");
    }

    if (subscription.status !== "pending") {
        throw new ApiError(
            400,
            "Payment is allowed only for pending subscriptions."
        );
    }

    if (subscription.paymentStatus !== "pending") {
        throw new ApiError(400, "This subscription is not awaiting payment.");
    }

    // ======================================
    // VALIDATE AMOUNT
    // ======================================

    const amount = Number(subscription.packageSnapshot?.price);

    if (!Number.isFinite(amount) || amount <= 0) {
        throw new ApiError(400, "Invalid subscription payment amount.");
    }

    const amountInPaise = Math.round(amount * 100);

    if (amountInPaise < 100) {
        throw new ApiError(400, "Payment amount must be at least ₹1.");
    }

    const currency = "INR";

    // ======================================
    // REUSE EXISTING UNPAID PAYMENT ORDER
    // ======================================

    const existingPayment = await Payment.findOne({
        subscriptionId: subscription._id,
        customerId,
        status: { $in: ["created", "pending"] },
        razorpayOrderId: { $ne: null },
    });

    if (existingPayment?.razorpayOrderId) {
        return {
            payment: existingPayment,
            razorpay: {
                key: process.env.RAZORPAY_KEY_ID,
                orderId: existingPayment.razorpayOrderId,
                amount: amountInPaise,
                currency,
            },
        };
    }

    // ======================================
    // CREATE RAZORPAY ORDER
    // ======================================

    const receipt = `sub_${subscription._id.toString().slice(-16)}_${Date.now()}`;

    let razorpayOrder;

    try {
        razorpayOrder = await razorpay.orders.create({
            amount: amountInPaise,
            currency,
            receipt,
            notes: {
                subscriptionId: subscription._id.toString(),
                customerId: customerId.toString(),
                packageId: subscription.packageId.toString(),
            },
        });
    } catch (error) {
        throw new ApiError(
            502,
            "Unable to create Razorpay order. Please try again."
        );
    }

    // ======================================
    // SAVE PAYMENT RECORD
    // ======================================

    let payment;

    try {
        payment = await Payment.create({
            customerId: subscription.customerId,
            subscriptionId: subscription._id,
            packageId: subscription.packageId,

            packageSnapshot: {
                name: subscription.packageSnapshot.name,
                planType: subscription.packageSnapshot.planType,
                mealPreference: subscription.packageSnapshot.mealPreference,
            },

            amount,
            currency,

            paymentGateway: "razorpay",
            razorpayOrderId: razorpayOrder.id,
            status: "created",

            receiptNumber: receipt,
        });

        // Attach payment record to subscription.
        // Subscription remains pending until verification.
        subscription.paymentId = payment._id;
        await subscription.save();

    } catch (error) {
        if (payment?._id) {
            await Payment.findByIdAndDelete(payment._id);
        }

        throw error;
    }

    // ======================================
    // RETURN PAYMENT DETAILS
    // ======================================

    return {
        payment,
        razorpay: {
            key: process.env.RAZORPAY_KEY_ID,
            orderId: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
        },
    };
};

export default createCustomerPaymentService;
