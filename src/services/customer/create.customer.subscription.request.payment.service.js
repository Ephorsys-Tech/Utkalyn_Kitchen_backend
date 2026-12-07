import mongoose from "mongoose";

import razorpay from "../../config/razorpay.js";
import Payment from "../../model/payment.model.js";
import Package from "../../model/package.model.js";
import CustomerModel from "../../model/customer.model.js";
import SubscriptionLead from "../../model/subscription.lead.model.js";
import ApiError from "../../utils/ApiError.js";

const createCustomerSubscriptionRequestPaymentService = async (
    customerId,
    payload
) => {
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
        throw new ApiError(401, "Invalid customer account.");
    }

    const { subscriptionRequestId } = payload || {};

    if (!mongoose.Types.ObjectId.isValid(subscriptionRequestId)) {
        throw new ApiError(400, "A valid subscription request ID is required.");
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
        throw new ApiError(500, "Razorpay configuration is missing.");
    }

    const customer = await CustomerModel.findById(customerId);

    if (!customer) {
        throw new ApiError(404, "Customer not found.");
    }

    if (
        !customer.isActive ||
        customer.isBlocked ||
        customer.accountStatus !== "active" ||
        !customer.isPhoneVerified
    ) {
        throw new ApiError(403, "Your account is not eligible for payment.");
    }

    const lead = await SubscriptionLead.findOne({
        _id: subscriptionRequestId,
        customer: customerId,
    });

    if (!lead) {
        throw new ApiError(404, "Subscription request not found.");
    }

    if (lead.status !== "payment_requested") {
        throw new ApiError(
            400,
            "Payment is available only after the team requests payment."
        );
    }

    if (lead.deliveryFeasibility !== "possible") {
        throw new ApiError(
            400,
            "Delivery has not been confirmed for this request."
        );
    }

    if (lead.subscriptionId) {
        throw new ApiError(
            409,
            "This request already has an active subscription."
        );
    }

    const verifiedPackage = lead.verifiedPackage || {};
    const packageId = verifiedPackage.packageId;

    if (!mongoose.Types.ObjectId.isValid(packageId)) {
        throw new ApiError(400, "The approved package is missing or invalid.");
    }

    const selectedPackage = await Package.findById(packageId).lean();

    if (!selectedPackage) {
        throw new ApiError(404, "The approved package record was not found.");
    }

    const price = Number(verifiedPackage.price);
    const durationDays = Number(verifiedPackage.durationDays);

    if (!Number.isFinite(price) || price <= 0) {
        throw new ApiError(400, "The approved package price is invalid.");
    }

    if (!Number.isInteger(durationDays) || durationDays < 1) {
        throw new ApiError(400, "The approved package duration is invalid.");
    }

    const foodPreference = lead.foodPreference;

    if (!["veg", "nonVeg"].includes(foodPreference)) {
        throw new ApiError(
            400,
            "The request has an invalid food preference."
        );
    }

    const startDate = lead.startDate;

    if (
        typeof startDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(startDate)
    ) {
        throw new ApiError(400, "The request has an invalid start date.");
    }

    const start = new Date(`${startDate}T00:00:00.000Z`);

    if (
        Number.isNaN(start.getTime()) ||
        start.toISOString().slice(0, 10) !== startDate
    ) {
        throw new ApiError(400, "The request has an invalid start date.");
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (start < today) {
        throw new ApiError(
            400,
            "The requested subscription start date is in the past."
        );
    }

    const delivery =
        lead.verifiedDeliveryDetails || lead.requestedDeliveryDetails;

    if (!delivery) {
        throw new ApiError(400, "Verified delivery details are missing.");
    }

    const requiredFields = [
        "fullName",
        "phone",
        "houseNo",
        "street",
        "addressType",
        "city",
        "state",
        "pincode",
    ];

    for (const field of requiredFields) {
        if (!String(delivery[field] || "").trim()) {
            throw new ApiError(
                400,
                `Verified delivery field '${field}' is missing.`
            );
        }
    }

    if (!["Home", "Work", "Other"].includes(delivery.addressType)) {
        throw new ApiError(
            400,
            "The verified delivery address type is invalid."
        );
    }

    if (!/^\d{6}$/.test(String(delivery.pincode).trim())) {
        throw new ApiError(400, "The verified PIN code is invalid.");
    }

    const phone = String(delivery.phone).replace(/\D/g, "");

    const normalizedPhone =
        phone.startsWith("91") && phone.length === 12
            ? phone.slice(2)
            : phone.startsWith("0") && phone.length === 11
                ? phone.slice(1)
                : phone;

    if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
        throw new ApiError(400, "The verified mobile number is invalid.");
    }

    // Reuse an existing unpaid order for this lead.
    let existingPayment = await Payment.findOne({
        customerId,
        subscriptionRequestId: lead._id,
        status: { $in: ["created", "pending"] },
    }).sort({ createdAt: -1 });

    if (existingPayment?.razorpayOrderId) {
        try {
            const existingOrder = await razorpay.orders.fetch(
                existingPayment.razorpayOrderId
            );

            return {
                payment: existingPayment,
                razorpay: {
                    key: keyId,
                    orderId: existingOrder.id,
                    amount: existingOrder.amount,
                    currency: existingOrder.currency,
                },
            };
        } catch (error) {
            console.error(
                "Unable to fetch previous Razorpay order:",
                error
            );
        }
    }

    const amountInPaise = Math.round(price * 100);

    if (amountInPaise < 100) {
        throw new ApiError(400, "Payment amount must be at least ₹1.");
    }

    const currency = "INR";

    const receipt = `req_${Date.now()}_${String(lead._id).slice(-8)}`;

    let razorpayOrder;

    try {
        razorpayOrder = await razorpay.orders.create({
            amount: amountInPaise,
            currency,
            receipt,
            notes: {
                customerId: String(customerId),
                subscriptionRequestId: String(lead._id),
                packageId: String(packageId),
            },
        });
    } catch (error) {
        console.error("Razorpay request payment order error:", error);

        throw new ApiError(
            502,
            "Unable to create payment order. Please try again."
        );
    }

    const payment = await Payment.create({
        customerId,
        subscriptionRequestId: lead._id,
        subscriptionId: null,
        packageId,

        packageSnapshot: {
            name: verifiedPackage.packageName || selectedPackage.name,
            planType: selectedPackage.planType,
            mealPreference: selectedPackage.mealPreference,
            price,
            durationDays,
        },

        checkoutSnapshot: {
            foodPreference,
            startDate,

            deliveryDetails: {
                fullName: String(delivery.fullName).trim(),
                phone: normalizedPhone,
                email: String(delivery.email || "")
                    .trim()
                    .toLowerCase(),
                houseNo: String(delivery.houseNo).trim(),
                street: String(delivery.street).trim(),
                landmark: String(delivery.landmark || "").trim(),
                addressType: delivery.addressType,
                city: String(delivery.city).trim(),
                state: String(delivery.state).trim(),
                pincode: String(delivery.pincode).trim(),
                instructions: String(delivery.instructions || "").trim(),
            },
        },

        amount: price,
        currency,
        paymentGateway: "razorpay",
        razorpayOrderId: razorpayOrder.id,
        status: "created",
        receiptNumber: receipt,
    });

    lead.paymentId = payment._id;

    await lead.save();

    return {
        payment,

        razorpay: {
            key: keyId,
            orderId: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
        },
    };
};

export default createCustomerSubscriptionRequestPaymentService;