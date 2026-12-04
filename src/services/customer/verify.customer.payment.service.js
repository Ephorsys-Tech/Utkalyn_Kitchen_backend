
import crypto from "crypto";
import mongoose from "mongoose";

import razorpay from "../../config/razorpay.js";
import Payment from "../../model/payment.model.js";
import Subscription from "../../model/subscription.model.js";
import CustomerModel from "../../model/customer.model.js";

import ApiError from "../../utils/ApiError.js";

// ======================================
// VERIFY CUSTOMER PAYMENT
// ======================================

const verifyCustomerPaymentService = async (
    customerId,
    payload
) => {

    // ======================================
    // VALIDATE REQUEST BODY
    // ======================================

    if (!payload || typeof payload !== "object") {
        throw new ApiError(
            400,
            "Payment verification data is required."
        );
    }

    const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
    } = payload;

    if (
        !razorpay_order_id ||
        !razorpay_payment_id ||
        !razorpay_signature
    ) {
        throw new ApiError(
            400,
            "Payment verification details are required."
        );
    }

    if (!mongoose.Types.ObjectId.isValid(customerId)) {
        throw new ApiError(401, "Invalid customer account.");
    }

    // ======================================
    // FIND PAYMENT
    // ======================================

    const payment = await Payment.findOne({
        customerId,
        razorpayOrderId: razorpay_order_id,
    });

    if (!payment) {
        throw new ApiError(404, "Payment record not found.");
    }

    // ======================================
    // HANDLE ALREADY VERIFIED PAYMENT
    // ======================================

    if (payment.status === "paid") {

        if (payment.razorpayPaymentId !== razorpay_payment_id) {
            throw new ApiError(
                409,
                "Payment is already verified with another payment ID."
            );
        }

        const subscription = await Subscription.findOne({
            _id: payment.subscriptionId,
            customerId,
        });

        if (!subscription) {
            throw new ApiError(404, "Subscription not found.");
        }

        return {
            payment,
            subscription,
            alreadyVerified: true,
        };
    }

    if (!["created", "pending"].includes(payment.status)) {
        throw new ApiError(
            400,
            "This payment cannot be verified."
        );
    }

    // ======================================
    // VERIFY RAZORPAY SIGNATURE
    // ======================================

    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keySecret) {
        throw new ApiError(
            500,
            "Razorpay configuration is missing."
        );
    }

    const generatedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");

    const receivedBuffer = Buffer.from(razorpay_signature, "hex");
    const generatedBuffer = Buffer.from(generatedSignature, "hex");

    if (
        receivedBuffer.length !== generatedBuffer.length ||
        !crypto.timingSafeEqual(
            receivedBuffer,
            generatedBuffer
        )
    ) {
        throw new ApiError(
            400,
            "Invalid payment signature."
        );
    }

    // ======================================
    // FETCH PAYMENT FROM RAZORPAY
    // ======================================

    let razorpayPayment;

    try {
        razorpayPayment = await razorpay.payments.fetch(
            razorpay_payment_id
        );

    } catch (error) {
        throw new ApiError(
            502,
            "Unable to verify payment with Razorpay."
        );
    }

    // ======================================
    // VERIFY PAYMENT DETAILS
    // ======================================

    if (
        razorpayPayment.order_id !== razorpay_order_id ||
        razorpayPayment.status !== "captured" ||
        Number(razorpayPayment.amount) !==
        Math.round(payment.amount * 100) ||
        razorpayPayment.currency !== payment.currency
    ) {
        throw new ApiError(
            400,
            "Payment details do not match the order or payment is not captured."
        );
    }

    // ======================================
    // FIND SUBSCRIPTION
    // ======================================

    const subscription = await Subscription.findOne({
        _id: payment.subscriptionId,
        customerId,
    });

    if (!subscription) {
        throw new ApiError(
            404,
            "Subscription not found."
        );
    }

    if (
        subscription.status !== "pending" ||
        subscription.paymentStatus !== "pending"
    ) {
        throw new ApiError(
            409,
            "Subscription is no longer awaiting payment."
        );
    }

    // ======================================
    // ACTIVATE SUBSCRIPTION TRANSACTIONALLY
    // ======================================

    const session = await mongoose.startSession();

    try {

        await session.withTransaction(async () => {

            // ======================================
            // UPDATE PAYMENT
            // ======================================

            const paymentUpdate = await Payment.updateOne(
                {
                    _id: payment._id,
                    customerId,
                    status: { $in: ["created", "pending"] },
                },
                {
                    $set: {
                        razorpayPaymentId: razorpay_payment_id,
                        paymentSignature: razorpay_signature,
                        paymentMethod: razorpayPayment.method || "",
                        status: "paid",
                        paidAt: new Date(),
                    },
                },
                { session }
            );

            if (paymentUpdate.modifiedCount !== 1) {
                throw new ApiError(
                    409,
                    "Payment has already been processed."
                );
            }

            // ======================================
            // ACTIVATE SUBSCRIPTION
            // ======================================

            const subscriptionUpdate = await Subscription.updateOne(
                {
                    _id: subscription._id,
                    customerId,
                    status: "pending",
                    paymentStatus: "pending",
                },
                {
                    $set: {
                        paymentId: payment._id,
                        paymentStatus: "paid",
                        status: "active",
                        activatedAt: new Date(),
                    },
                },
                { session }
            );

            if (subscriptionUpdate.modifiedCount !== 1) {
                throw new ApiError(
                    409,
                    "Subscription activation failed."
                );
            }

            // ======================================
            // UPDATE CUSTOMER CURRENT SUBSCRIPTION
            // ======================================

            const customerUpdate = await CustomerModel.updateOne(
                {
                    _id: customerId,
                },
                {
                    $set: {
                        currentSubscription: subscription._id,
                    },
                },
                { session }
            );

            if (customerUpdate.matchedCount !== 1) {
                throw new ApiError(
                    404,
                    "Customer not found."
                );
            }

        });

    } finally {
        await session.endSession();
    }

    // ======================================
    // FETCH UPDATED RECORDS
    // ======================================

    const updatedPayment = await Payment.findById(
        payment._id
    );

    const updatedSubscription = await Subscription.findById(
        subscription._id
    );

    // ======================================
    // RETURN RESULT
    // ======================================

    return {
        payment: updatedPayment,
        subscription: updatedSubscription,
        alreadyVerified: false,
    };
};

export default verifyCustomerPaymentService;
