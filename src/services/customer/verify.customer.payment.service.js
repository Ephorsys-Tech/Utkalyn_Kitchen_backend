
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
    // VALIDATE REQUEST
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
        !razorpay_payment_id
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
    // FIND PAYMENT RECORD
    // ======================================

    const payment = await Payment.findOne({
        customerId,
        razorpayOrderId: razorpay_order_id,
    });

    if (!payment) {
        throw new ApiError(404, "Payment record not found.");
    }

    // ======================================
    // CHECK PAYMENT STATUS
    // ======================================

    const alreadyPaid = payment.status === "paid";

    if (alreadyPaid) {
        if (
            payment.razorpayPaymentId !== razorpay_payment_id
        ) {
            throw new ApiError(
                409,
                "Payment is already verified with another payment ID."
            );
        }
    } else {
        if (!["created", "pending"].includes(payment.status)) {
            throw new ApiError(
                400,
                "This payment cannot be verified."
            );
        }

        // ======================================
        // VERIFY RAZORPAY SIGNATURE
        // ======================================

        if (!razorpay_signature) {
            throw new ApiError(
                400,
                "Razorpay payment signature is required."
            );
        }

        const keySecret = process.env.RAZORPAY_KEY_SECRET;

        if (!keySecret) {
            throw new ApiError(
                500,
                "Razorpay configuration is missing."
            );
        }

        const generatedSignature = crypto
            .createHmac("sha256", keySecret)
            .update(
                `${razorpay_order_id}|${razorpay_payment_id}`
            )
            .digest("hex");

        const isValidHex = /^[a-f0-9]+$/i.test(
            razorpay_signature
        );

        if (!isValidHex) {
            throw new ApiError(
                400,
                "Invalid payment signature."
            );
        }

        const receivedBuffer = Buffer.from(
            razorpay_signature,
            "hex"
        );

        const generatedBuffer = Buffer.from(
            generatedSignature,
            "hex"
        );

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
        Math.round(Number(payment.amount) * 100) ||
        razorpayPayment.currency !== payment.currency
    ) {
        throw new ApiError(
            400,
            "Payment details do not match or payment is not captured."
        );
    }

    // ======================================
    // FETCH SUBSCRIPTION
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

    // ======================================
    // UPDATE DATABASE TRANSACTIONALLY
    // ======================================

    const session = await mongoose.startSession();

    try {
        await session.withTransaction(async () => {

            // ======================================
            // FETCH LATEST PAYMENT
            // ======================================

            const latestPayment = await Payment.findOne({
                _id: payment._id,
                customerId,
            }).session(session);

            if (!latestPayment) {
                throw new ApiError(
                    404,
                    "Payment record not found."
                );
            }

            // ======================================
            // HANDLE CONCURRENT VERIFICATION
            // ======================================

            if (latestPayment.status === "paid") {
                if (
                    latestPayment.razorpayPaymentId !==
                    razorpay_payment_id
                ) {
                    throw new ApiError(
                        409,
                        "Payment is already verified with another payment ID."
                    );
                }
            } else {
                if (
                    !["created", "pending"].includes(
                        latestPayment.status
                    )
                ) {
                    throw new ApiError(
                        409,
                        "Payment has already been processed."
                    );
                }

                latestPayment.razorpayPaymentId =
                    razorpay_payment_id;

                latestPayment.paymentSignature =
                    razorpay_signature;

                latestPayment.paymentMethod =
                    razorpayPayment.method || "";

                latestPayment.status = "paid";
                latestPayment.paidAt = new Date();

                await latestPayment.save({ session });
            }

            // ======================================
            // FETCH LATEST SUBSCRIPTION
            // ======================================

            const latestSubscription =
                await Subscription.findOne({
                    _id: payment.subscriptionId,
                    customerId,
                }).session(session);

            if (!latestSubscription) {
                throw new ApiError(
                    404,
                    "Subscription not found."
                );
            }

            // ======================================
            // ACTIVATE OR REPAIR SUBSCRIPTION
            // ======================================

            if (
                latestSubscription.status === "pending" &&
                latestSubscription.paymentStatus === "pending"
            ) {
                latestSubscription.paymentId = payment._id;
                latestSubscription.paymentStatus = "paid";
                latestSubscription.status = "active";
                latestSubscription.activatedAt = new Date();

                await latestSubscription.save({ session });

            } else if (
                latestSubscription.status === "active" &&
                latestSubscription.paymentStatus === "paid"
            ) {
                // Already activated. Ensure it belongs
                // to this payment record.

                if (
                    latestSubscription.paymentId &&
                    latestSubscription.paymentId.toString() !==
                    payment._id.toString()
                ) {
                    throw new ApiError(
                        409,
                        "Subscription is linked to another payment."
                    );
                }

                if (!latestSubscription.paymentId) {
                    latestSubscription.paymentId = payment._id;
                    await latestSubscription.save({ session });
                }

            } else {
                throw new ApiError(
                    409,
                    "Subscription cannot be activated with its current status."
                );
            }

            // ======================================
            // UPDATE CUSTOMER CURRENT SUBSCRIPTION
            // ======================================

            const customerUpdate =
                await CustomerModel.updateOne(
                    {
                        _id: customerId,
                    },
                    {
                        $set: {
                            currentSubscription: payment.subscriptionId,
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
        payment.subscriptionId
    );

    // ======================================
    // RETURN RESULT
    // ======================================

    return {
        payment: updatedPayment,
        subscription: updatedSubscription,
        alreadyVerified: alreadyPaid,
        message: "Payment verified and subscription activated successfully.",
    };
};

export default verifyCustomerPaymentService;
