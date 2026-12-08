
import crypto from "crypto";
import mongoose from "mongoose";

import razorpay from "../../config/razorpay.js";
import Payment from "../../model/payment.model.js";
import Subscription from "../../model/subscription.model.js";
import CustomerModel from "../../model/customer.model.js";
import SubscriptionLead from "../../model/subscription.lead.model.js";
import ApiError from "../../utils/ApiError.js";
import generateAndSendInvoice from "./invoice.service.js";

const PLAN_RULES = {
    trial: {
        skipPolicy: {
            allowed: false,
            maxSkipDays: 0,
            maxExtensionDays: 0,
            advanceNoticeDays: 1,
        },
    },

    weekly: {
        skipPolicy: {
            allowed: true,
            maxSkipDays: 1,
            maxExtensionDays: 1,
            advanceNoticeDays: 1,
        },
    },

    monthly: {
        skipPolicy: {
            allowed: true,
            maxSkipDays: 5,
            maxExtensionDays: 5,
            advanceNoticeDays: 1,
        },
    },
};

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

const verifyCustomerSubscriptionRequestPaymentService = async (
    customerId,
    payload
) => {
    if (!payload || typeof payload !== "object") {
        throw new ApiError(400, "Payment verification data is required.");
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

    const payment = await Payment.findOne({
        customerId,
        razorpayOrderId: razorpay_order_id,
        subscriptionRequestId: { $ne: null },
    });

    if (!payment) {
        throw new ApiError(
            404,
            "Subscription request payment not found."
        );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keySecret) {
        throw new ApiError(500, "Razorpay configuration is missing.");
    }

    const generatedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");

    if (!/^[a-f0-9]+$/i.test(razorpay_signature)) {
        throw new ApiError(400, "Invalid payment signature.");
    }

    const receivedBuffer = Buffer.from(razorpay_signature, "hex");
    const generatedBuffer = Buffer.from(generatedSignature, "hex");

    if (
        receivedBuffer.length !== generatedBuffer.length ||
        !crypto.timingSafeEqual(
            receivedBuffer,
            generatedBuffer
        )
    ) {
        throw new ApiError(400, "Invalid payment signature.");
    }

    let razorpayPayment;

    try {
        razorpayPayment = await razorpay.payments.fetch(
            razorpay_payment_id
        );
    } catch (error) {
        console.error("Razorpay payment fetch error:", error);

        throw new ApiError(
            502,
            "Unable to verify payment with Razorpay."
        );
    }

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

    const session = await mongoose.startSession();

    let subscriptionId = null;
    let alreadyVerified = false;

    try {
        await session.withTransaction(async () => {
            const latestPayment = await Payment.findOne({
                _id: payment._id,
                customerId,
                subscriptionRequestId: payment.subscriptionRequestId,
            }).session(session);

            if (!latestPayment) {
                throw new ApiError(404, "Payment record not found.");
            }

            const lead = await SubscriptionLead.findOne({
                _id: latestPayment.subscriptionRequestId,
                customer: customerId,
            }).session(session);

            if (!lead) {
                throw new ApiError(404, "Subscription request not found.");
            }

            // Handle duplicate verification safely.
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

                if (!latestPayment.subscriptionId) {
                    throw new ApiError(
                        409,
                        "Paid payment does not have a linked subscription."
                    );
                }

                const existingSubscription = await Subscription.findOne({
                    _id: latestPayment.subscriptionId,
                    customerId,
                }).session(session);

                if (!existingSubscription) {
                    throw new ApiError(
                        409,
                        "Linked subscription was not found."
                    );
                }

                subscriptionId = existingSubscription._id;
                alreadyVerified = true;

                lead.paymentId = latestPayment._id;
                lead.subscriptionId = existingSubscription._id;
                lead.status = "converted";
                lead.convertedAt =
                    lead.convertedAt || new Date();

                await lead.save({ session });

                return;
            }

            if (!["created", "pending"].includes(latestPayment.status)) {
                throw new ApiError(
                    409,
                    "This payment has already been processed."
                );
            }

            if (lead.status !== "payment_requested") {
                throw new ApiError(
                    409,
                    "This subscription request is no longer awaiting payment."
                );
            }

            if (lead.deliveryFeasibility !== "possible") {
                throw new ApiError(
                    400,
                    "Delivery is not confirmed for this request."
                );
            }

            const checkout = latestPayment.checkoutSnapshot;
            const snapshot = latestPayment.packageSnapshot;

            if (
                !checkout ||
                !checkout.deliveryDetails ||
                !snapshot
            ) {
                throw new ApiError(
                    400,
                    "Payment checkout snapshot is incomplete."
                );
            }

            if (!["veg", "nonVeg"].includes(checkout.foodPreference)) {
                throw new ApiError(
                    400,
                    "Invalid food preference in payment record."
                );
            }

            const planRules = PLAN_RULES[snapshot.planType];

            if (!planRules) {
                throw new ApiError(
                    400,
                    "Invalid subscription plan type."
                );
            }

            const durationDays = Number(snapshot.durationDays);

            if (
                !Number.isInteger(durationDays) ||
                durationDays < 1
            ) {
                throw new ApiError(
                    400,
                    "Invalid approved package duration."
                );
            }

            const price = Number(latestPayment.amount);

            if (!Number.isFinite(price) || price <= 0) {
                throw new ApiError(
                    400,
                    "Invalid payment amount."
                );
            }

            const dates = getSubscriptionDates(
                checkout.startDate,
                durationDays
            );

            const delivery = checkout.deliveryDetails;

            // Mark payment as paid inside the transaction.
            latestPayment.razorpayPaymentId = razorpay_payment_id;
            latestPayment.paymentSignature = razorpay_signature;
            latestPayment.paymentMethod =
                razorpayPayment.method || "";
            latestPayment.status = "paid";
            latestPayment.paidAt = new Date();

            await latestPayment.save({ session });

            // Create subscription only after successful verification.
            const [newSubscription] = await Subscription.create(
                [
                    {
                        customerId: latestPayment.customerId,
                        packageId: latestPayment.packageId,

                        packageSnapshot: {
                            name: snapshot.name,
                            planType: snapshot.planType,
                            mealPreference: snapshot.mealPreference,
                            durationDays,
                            price,
                        },

                        foodPreference: checkout.foodPreference,

                        deliveryDetails: {
                            fullName: delivery.fullName,
                            phone: delivery.phone,
                            email: delivery.email || "",
                            houseNo: delivery.houseNo,
                            street: delivery.street,
                            landmark: delivery.landmark || "",
                            addressType: delivery.addressType,
                            city: delivery.city,
                            state: delivery.state,
                            pincode: delivery.pincode,
                            instructions: delivery.instructions || "",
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

            latestPayment.subscriptionId = newSubscription._id;

            await latestPayment.save({ session });

            const customerUpdate = await CustomerModel.updateOne(
                { _id: customerId },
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
                throw new ApiError(404, "Customer not found.");
            }

            lead.paymentId = latestPayment._id;
            lead.subscriptionId = newSubscription._id;
            lead.status = "converted";
            lead.convertedAt = new Date();

            await lead.save({ session });
        });
    } finally {
        await session.endSession();
    }

    // Fetch updated payment and subscription.
    const [updatedPayment, updatedSubscription] =
        await Promise.all([
            Payment.findById(payment._id),
            Subscription.findById(subscriptionId),
        ]);

    // Generate PDF invoice and send it by email.
    let invoice = null;
    let invoiceEmailSent = false;

    try {
        invoice = await generateAndSendInvoice({
            payment: updatedPayment,
            subscription: updatedSubscription,
        });

        invoiceEmailSent = Boolean(invoice?.emailSentAt);

        console.log(
            "INVOICE PROCESSED SUCCESSFULLY:",
            invoice?.invoiceNumber
        );

        console.log(
            "INVOICE EMAIL SENT:",
            invoiceEmailSent
        );

    } catch (error) {
        console.error(
            "INVOICE GENERATION / EMAIL FAILED:",
            error
        );
    }

    return {
        payment: updatedPayment,
        subscription: updatedSubscription,
        alreadyVerified,

        invoice: invoice
            ? {
                invoiceNumber: invoice.invoiceNumber,
                emailSent: invoiceEmailSent,
            }
            : null,

        message: alreadyVerified
            ? "Payment was already verified successfully."
            : "Payment verified and subscription activated successfully.",
    };
};

export default verifyCustomerSubscriptionRequestPaymentService;
