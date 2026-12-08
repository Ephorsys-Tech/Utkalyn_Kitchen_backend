
import crypto from "crypto";
import mongoose from "mongoose";

import razorpay from "../../config/razorpay.js";
import Payment from "../../model/payment.model.js";
import Subscription from "../../model/subscription.model.js";
import CustomerModel from "../../model/customer.model.js";

import ApiError from "../../utils/ApiError.js";
import generateAndSendInvoice from "./invoice.service.js";


// ======================================
// SUBSCRIPTION PLAN RULES
// ======================================

const PLAN_RULES = {
    trial: {
        durationDays: 7,
        skipPolicy: {
            allowed: false,
            maxSkipDays: 0,
            maxExtensionDays: 0,
            advanceNoticeDays: 1,
        },
    },

    weekly: {
        durationDays: 7,
        skipPolicy: {
            allowed: true,
            maxSkipDays: 1,
            maxExtensionDays: 1,
            advanceNoticeDays: 1,
        },
    },

    monthly: {
        durationDays: 30,
        skipPolicy: {
            allowed: true,
            maxSkipDays: 5,
            maxExtensionDays: 5,
            advanceNoticeDays: 1,
        },
    },
};

// ======================================
// CALCULATE SUBSCRIPTION DATES
// ======================================

const getSubscriptionDates = (startDate, durationDays) => {
    if (
        typeof startDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(startDate)
    ) {
        throw new ApiError(400, "Invalid subscription start date.");
    }

    const start = new Date(`${startDate}T00:00:00.000Z`);

    if (
        Number.isNaN(start.getTime()) ||
        start.toISOString().slice(0, 10) !== startDate
    ) {
        throw new ApiError(400, "Invalid subscription start date.");
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (start < today) {
        throw new ApiError(
            400,
            "Subscription start date cannot be in the past."
        );
    }

    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + durationDays - 1);

    return {
        startDate: start,
        originalEndDate: end,
        currentEndDate: end,
    };
};

// ======================================
// VERIFY CUSTOMER PAYMENT
// ======================================

const verifyCustomerPaymentService = async (
    customerId,
    payload
) => {

    // ======================================
    // 1. VALIDATE REQUEST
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

    if (!razorpay_order_id || !razorpay_payment_id) {
        throw new ApiError(
            400,
            "Payment verification details are required."
        );
    }

    if (!mongoose.Types.ObjectId.isValid(customerId)) {
        throw new ApiError(401, "Invalid customer account.");
    }

    // ======================================
    // 2. FIND PAYMENT RECORD
    // ======================================

    const payment = await Payment.findOne({
        customerId,
        razorpayOrderId: razorpay_order_id,
    });

    if (!payment) {
        throw new ApiError(404, "Payment record not found.");
    }

    const alreadyPaid = payment.status === "paid";

    // ======================================
    // 3. CHECK PAYMENT STATUS
    // ======================================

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
        // 4. VERIFY RAZORPAY SIGNATURE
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
    // 5. FETCH PAYMENT FROM RAZORPAY
    // ======================================

    let razorpayPayment;

    try {
        razorpayPayment = await razorpay.payments.fetch(
            razorpay_payment_id
        );
    } catch (error) {
        console.error("RAZORPAY FETCH ERROR:", error);

        throw new ApiError(
            502,
            "Unable to verify payment with Razorpay."
        );
    }

    // ======================================
    // 6. VERIFY PAYMENT DETAILS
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
    // 7. VALIDATE CHECKOUT SNAPSHOT
    // ======================================

    const checkout = payment.checkoutSnapshot;

    if (!checkout) {
        throw new ApiError(
            400,
            "Checkout details are missing from the payment record."
        );
    }

    const {
        foodPreference,
        startDate,
        deliveryDetails,
    } = checkout;

    if (!["veg", "nonVeg"].includes(foodPreference)) {
        throw new ApiError(
            400,
            "Invalid food preference in checkout details."
        );
    }

    if (!deliveryDetails) {
        throw new ApiError(
            400,
            "Delivery details are missing from checkout."
        );
    }

    // ======================================
    // 8. VALIDATE PACKAGE SNAPSHOT
    // ======================================

    const packageSnapshot = payment.packageSnapshot;

    if (
        !packageSnapshot ||
        !packageSnapshot.name ||
        !packageSnapshot.planType ||
        !packageSnapshot.mealPreference
    ) {
        throw new ApiError(
            400,
            "Package details are missing from the payment record."
        );
    }

    const planRules = PLAN_RULES[packageSnapshot.planType];

    if (!planRules) {
        throw new ApiError(
            400,
            "Invalid subscription plan type."
        );
    }

    const durationDays = planRules.durationDays;
    const packagePrice = Number(payment.amount);

    if (
        !Number.isFinite(packagePrice) ||
        packagePrice < 0
    ) {
        throw new ApiError(
            400,
            "Invalid payment amount."
        );
    }

    const dates = getSubscriptionDates(
        startDate,
        durationDays
    );

    // ======================================
    // 9. START DATABASE TRANSACTION
    // ======================================

    const session = await mongoose.startSession();

    let subscriptionId = null;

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

                // Reuse existing subscription
                if (latestPayment.subscriptionId) {

                    const existingSubscription =
                        await Subscription.findOne({
                            _id: latestPayment.subscriptionId,
                            customerId,
                        }).session(session);

                    if (!existingSubscription) {
                        throw new ApiError(
                            409,
                            "Linked subscription record was not found."
                        );
                    }

                    subscriptionId = existingSubscription._id;

                    return;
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

                // ======================================
                // MARK PAYMENT AS PAID
                // ======================================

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
            // 10. CREATE SUBSCRIPTION AFTER PAYMENT
            // ======================================

            const [newSubscription] = await Subscription.create(
                [
                    {
                        customerId: latestPayment.customerId,

                        packageId: latestPayment.packageId,

                        packageSnapshot: {
                            name: packageSnapshot.name,
                            planType: packageSnapshot.planType,
                            mealPreference:
                                packageSnapshot.mealPreference,
                            durationDays,
                            price: packagePrice,
                        },

                        foodPreference,

                        deliveryDetails: {
                            fullName:
                                deliveryDetails.fullName?.trim(),

                            phone:
                                deliveryDetails.phone?.trim(),

                            email:
                                deliveryDetails.email
                                    ?.trim()
                                    .toLowerCase() || "",

                            houseNo:
                                deliveryDetails.houseNo?.trim(),

                            street:
                                deliveryDetails.street?.trim(),

                            landmark:
                                deliveryDetails.landmark?.trim() || "",

                            addressType:
                                deliveryDetails.addressType,

                            city:
                                deliveryDetails.city?.trim(),

                            state:
                                deliveryDetails.state?.trim(),

                            pincode:
                                String(
                                    deliveryDetails.pincode || ""
                                ).trim(),

                            instructions:
                                deliveryDetails.instructions?.trim() || "",
                        },

                        startDate: dates.startDate,
                        originalEndDate: dates.originalEndDate,
                        currentEndDate: dates.currentEndDate,

                        totalServiceDays: durationDays,
                        completedServiceDays: 0,
                        remainingServiceDays: durationDays,

                        skipPolicy: {
                            ...planRules.skipPolicy,
                        },

                        skipUsage: {
                            usedSkipDays: 0,
                            extendedDays: 0,
                        },

                        paymentId: latestPayment._id,
                        paymentStatus: "paid",
                        status: "active",
                        activatedAt: new Date(),
                    },
                ],
                { session }
            );

            subscriptionId = newSubscription._id;

            // ======================================
            // 11. LINK SUBSCRIPTION TO PAYMENT
            // ======================================

            latestPayment.subscriptionId =
                newSubscription._id;

            await latestPayment.save({ session });

            // ======================================
            // 12. UPDATE CUSTOMER HISTORY
            // ======================================

            const customerUpdate =
                await CustomerModel.updateOne(
                    {
                        _id: customerId,
                    },
                    {
                        $addToSet: {
                            subscriptionHistory: newSubscription._id,
                        },
                        $set: {
                            currentSubscription: newSubscription._id,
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
    // 13. FETCH UPDATED RECORDS
    // ======================================

    const updatedPayment = await Payment.findById(
        payment._id
    );

    const updatedSubscription = await Subscription.findById(
        subscriptionId
    );

    if (!updatedPayment || !updatedSubscription) {
        throw new ApiError(
            500,
            "Payment or subscription record could not be retrieved."
        );
    }

    // ======================================
    // 14. GENERATE AND SEND INVOICE
    // ======================================

    let invoice = null;
    let invoiceEmailSent = false;

    try {

        invoice = await generateAndSendInvoice({
            payment: updatedPayment,
            subscription: updatedSubscription,
        });

        invoiceEmailSent = Boolean(invoice?.emailSentAt);

    } catch (error) {

        // Payment is already successful.
        // Invoice failure must not reverse subscription activation.

        console.error(
            "INVOICE GENERATION / EMAIL FAILED:",
            error
        );
    }

    // ======================================
    // 15. RETURN RESPONSE
    // ======================================

    return {
        payment: updatedPayment,
        subscription: updatedSubscription,

        alreadyVerified: alreadyPaid,

        invoice: invoice
            ? {
                invoiceNumber: invoice.invoiceNumber,
                emailSent: invoiceEmailSent,
            }
            : {
                invoiceNumber: null,
                emailSent: false,
            },

        message:
            "Payment verified and subscription activated successfully.",
    };
};

export default verifyCustomerPaymentService;
