
import mongoose from "mongoose";

import razorpay from "../../config/razorpay.js";
import Payment from "../../model/payment.model.js";
import Package from "../../model/package.model.js";
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";

const normalizePhone = (phone) => {
    let digits = String(phone || "").replace(/\D/g, "");

    if (digits.startsWith("91") && digits.length === 12) {
        digits = digits.slice(2);
    }

    if (digits.startsWith("0") && digits.length === 11) {
        digits = digits.slice(1);
    }

    return digits;
};

const validateStartDate = (startDate) => {
    if (
        typeof startDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(startDate)
    ) {
        throw new ApiError(400, "Please provide a valid start date.");
    }

    const date = new Date(`${startDate}T00:00:00.000Z`);

    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== startDate
    ) {
        throw new ApiError(400, "Invalid subscription start date.");
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (date < today) {
        throw new ApiError(400, "Subscription start date cannot be in the past.");
    }
};

const createCustomerPaymentService = async (customerId, payload) => {
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
        throw new ApiError(401, "Invalid customer account.");
    }

    const razorpayKeyId = process.env.RAZORPAY_KEY_ID;

    if (!razorpayKeyId || !process.env.RAZORPAY_KEY_SECRET) {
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
        throw new ApiError(403, "Your account is not eligible for subscription.");
    }

    const {
        packageId,
        foodPreference,
        startDate,
        deliveryDetails,
    } = payload || {};

    if (!mongoose.Types.ObjectId.isValid(packageId)) {
        throw new ApiError(400, "Please select a valid package.");
    }

    const selectedPackage = await Package.findOne({
        _id: packageId,
        isActive: true,
    });

    if (!selectedPackage) {
        throw new ApiError(404, "Selected package is unavailable.");
    }

    if (!["veg", "nonVeg"].includes(foodPreference)) {
        throw new ApiError(400, "Please select a valid food preference.");
    }

    validateStartDate(startDate);

    if (!deliveryDetails || typeof deliveryDetails !== "object") {
        throw new ApiError(400, "Delivery details are required.");
    }

    const {
        fullName,
        phone,
        email,
        houseNo,
        street,
        landmark,
        addressType,
        city,
        state,
        pincode,
        instructions,
    } = deliveryDetails;

    const normalizedPhone = normalizePhone(phone);

    if (!fullName?.trim()) {
        throw new ApiError(400, "Delivery contact name is required.");
    }

    if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
        throw new ApiError(400, "Please provide a valid 10-digit mobile number.");
    }

    if (
        email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
        throw new ApiError(400, "Please provide a valid email address.");
    }

    if (!houseNo?.trim() || !street?.trim()) {
        throw new ApiError(400, "House number and street are required.");
    }

    if (!city?.trim() || !state?.trim()) {
        throw new ApiError(400, "City and state are required.");
    }

    if (!/^\d{6}$/.test(String(pincode || "").trim())) {
        throw new ApiError(400, "Please provide a valid 6-digit PIN code.");
    }

    if (!["Home", "Work", "Other"].includes(addressType)) {
        throw new ApiError(400, "Please select a valid address type.");
    }

    const amount = Number(selectedPackage.price);
    const durationDays = Number(selectedPackage.durationDays);

    if (
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !Number.isInteger(durationDays) ||
        durationDays < 1
    ) {
        throw new ApiError(400, "Selected package has invalid pricing or duration.");
    }

    const amountInPaise = Math.round(amount * 100);
    const currency = "INR";

    if (amountInPaise < 100) {
        throw new ApiError(400, "Payment amount must be at least ₹1.");
    }

    const receipt = `pay_${Date.now()}_${customerId
        .toString()
        .slice(-8)}`;

    let razorpayOrder;

    try {
        razorpayOrder = await razorpay.orders.create({
            amount: amountInPaise,
            currency,
            receipt,
            notes: {
                customerId: customerId.toString(),
                packageId: selectedPackage._id.toString(),
            },
        });
    } catch (error) {
        console.error("Razorpay order creation error:", error);

        throw new ApiError(
            502,
            "Unable to create Razorpay order. Please try again."
        );
    }

    let payment;

    try {
        payment = await Payment.create({
            customerId: customer._id,
            subscriptionId: null,
            packageId: selectedPackage._id,

            packageSnapshot: {
                name: selectedPackage.name,
                planType: selectedPackage.planType,
                mealPreference: selectedPackage.mealPreference,
            },

            checkoutSnapshot: {
                foodPreference,
                startDate,
                deliveryDetails: {
                    fullName: fullName.trim(),
                    phone: normalizedPhone,
                    email: email?.trim().toLowerCase() || "",
                    houseNo: houseNo.trim(),
                    street: street.trim(),
                    landmark: landmark?.trim() || "",
                    addressType,
                    city: city.trim(),
                    state: state.trim(),
                    pincode: String(pincode).trim(),
                    instructions: instructions?.trim() || "",
                },
            },

            amount,
            currency,
            paymentGateway: "razorpay",
            razorpayOrderId: razorpayOrder.id,
            status: "created",
            receiptNumber: receipt,
        });
    } catch (error) {
        console.error("Payment record creation error:", error);

        throw new ApiError(
            500,
            "Payment order was created, but payment record could not be saved. Please contact support before retrying."
        );
    }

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
