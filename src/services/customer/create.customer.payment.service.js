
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
    // VALIDATE RAZORPAY CONFIGURATION
    // ======================================

    const razorpayKeyId = process.env.RAZORPAY_KEY_ID;

    if (!razorpayKeyId) {
        throw new ApiError(
            500,
            "Razorpay configuration is missing."
        );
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

    if (
        subscription.status !== "pending" ||
        subscription.paymentStatus !== "pending"
    ) {
        throw new ApiError(
            400,
            "This subscription is not awaiting payment."
        );
    }

    // ======================================
    // VALIDATE AMOUNT
    // ======================================

    const amount = Number(subscription.packageSnapshot?.price);

    if (!Number.isFinite(amount) || amount <= 0) {
        throw new ApiError(400, "Invalid subscription payment amount.");
    }

    const amountInPaise = Math.round(amount * 100);
    const currency = "INR";

    if (amountInPaise < 100) {
        throw new ApiError(
            400,
            "Payment amount must be at least ₹1."
        );
    }

    // ======================================
    // FIND EXISTING UNPAID PAYMENT
    // ======================================

    const existingPayment = await Payment.findOne({
        subscriptionId: subscription._id,
        customerId,
        status: { $in: ["created", "pending"] },
        razorpayOrderId: { $ne: null },
    }).sort({ createdAt: -1 });

    // ======================================
    // CHECK EXISTING RAZORPAY ORDER
    // ======================================

    if (existingPayment?.razorpayOrderId) {
        let existingOrder;

        try {
            existingOrder = await razorpay.orders.fetch(
                existingPayment.razorpayOrderId
            );
        } catch (error) {
            throw new ApiError(
                502,
                "Unable to check the existing Razorpay order. Please try again."
            );
        }

        // Validate existing order details.
        if (
            existingOrder.amount !== amountInPaise ||
            existingOrder.currency !== currency
        ) {
            throw new ApiError(
                409,
                "Existing Razorpay order amount or currency does not match."
            );
        }

        // Never reopen an already-paid order.
        if (existingOrder.status === "paid") {
            throw new ApiError(
                409,
                "This payment has already been completed with Razorpay. Please refresh your subscriptions or contact support."
            );
        }

        // Reuse only an unpaid order.
        if (
            existingOrder.status === "created" ||
            existingOrder.status === "attempted"
        ) {
            return {
                payment: existingPayment,
                razorpay: {
                    key: razorpayKeyId,
                    orderId: existingOrder.id,
                    amount: existingOrder.amount,
                    currency: existingOrder.currency,
                },
            };
        }

        throw new ApiError(
            409,
            "The existing Razorpay order cannot be used. Please contact support."
        );
    }

    // ======================================
    // CREATE NEW RAZORPAY ORDER
    // ======================================

    const receipt = `sub_${subscription._id
        .toString()
        .slice(-16)}_${Date.now()}`;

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
            key: razorpayKeyId,
            orderId: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
        },
    };
};

export default createCustomerPaymentService;
