import mongoose from "mongoose";

import Subscription from "../../model/subscription.model.js";
import Package from "../../model/package.model.js";
import CustomerModel from "../../model/customer.model.js";

import ApiError from "../../utils/ApiError.js";

// ======================================
// NORMALIZE INDIAN PHONE NUMBER
// ======================================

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

// ======================================
// VALIDATE START DATE
// ======================================

const getSubscriptionDates = (startDate, durationDays) => {
    if (
        typeof startDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(startDate)
    ) {
        throw new ApiError(400, "Please provide a valid start date.");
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
        throw new ApiError(400, "Subscription start date cannot be in the past.");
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
// CREATE CUSTOMER SUBSCRIPTION
// ======================================

const createCustomerSubscriptionService = async (
    customerId,
    payload
) => {
    // ======================================
    // VALIDATE CUSTOMER
    // ======================================

    if (!mongoose.Types.ObjectId.isValid(customerId)) {
        throw new ApiError(401, "Invalid customer account.");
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

    // ======================================
    // VALIDATE PACKAGE ID
    // ======================================

    const { packageId, foodPreference, startDate, deliveryDetails } = payload;

    if (!packageId || !mongoose.Types.ObjectId.isValid(packageId)) {
        throw new ApiError(400, "Please select a valid package.");
    }

    // ======================================
    // FETCH PACKAGE FROM DATABASE
    // ======================================

    const selectedPackage = await Package.findOne({
        _id: packageId,
        isActive: true,
    });

    if (!selectedPackage) {
        throw new ApiError(404, "Selected package is unavailable.");
    }

    // ======================================
    // VALIDATE FOOD PREFERENCE
    // ======================================

    if (!["veg", "nonVeg"].includes(foodPreference)) {
        throw new ApiError(400, "Please select a valid food preference.");
    }

    // ======================================
    // VALIDATE DELIVERY DETAILS
    // ======================================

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

    if (!houseNo?.trim()) {
        throw new ApiError(400, "House / flat number is required.");
    }

    if (!street?.trim()) {
        throw new ApiError(400, "Street / area is required.");
    }

    if (!city?.trim()) {
        throw new ApiError(400, "City is required.");
    }

    if (!state?.trim()) {
        throw new ApiError(400, "State is required.");
    }

    if (!/^\d{6}$/.test(String(pincode || "").trim())) {
        throw new ApiError(400, "Please provide a valid 6-digit PIN code.");
    }

    if (!["Home", "Work", "Other"].includes(addressType)) {
        throw new ApiError(400, "Please select a valid address type.");
    }

    // ======================================
    // VALIDATE PACKAGE DURATION AND PRICE
    // ======================================

    const durationDays = Number(selectedPackage.durationDays);
    const packagePrice = Number(selectedPackage.price);

    if (
        !Number.isInteger(durationDays) ||
        durationDays < 1 ||
        !Number.isFinite(packagePrice) ||
        packagePrice < 0
    ) {
        throw new ApiError(400, "Selected package has invalid pricing or duration.");
    }

    // ======================================
    // CALCULATE SUBSCRIPTION DATES
    // ======================================

    const dates = getSubscriptionDates(startDate, durationDays);

    // ======================================
    // CREATE SUBSCRIPTION
    // ======================================

    const subscription = await Subscription.create({
        customerId: customer._id,

        packageId: selectedPackage._id,

        packageSnapshot: {
            name: selectedPackage.name,
            planType: selectedPackage.planType,
            mealPreference: selectedPackage.mealPreference,
            durationDays,
            price: packagePrice,
        },

        foodPreference,

        // Permanent snapshot of selected delivery address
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

        startDate: dates.startDate,
        originalEndDate: dates.originalEndDate,
        currentEndDate: dates.currentEndDate,

        totalServiceDays: durationDays,
        completedServiceDays: 0,
        remainingServiceDays: durationDays,

        skipPolicy: {
            allowed: selectedPackage.skipPolicy?.allowed ?? false,
            maxSkipDays: selectedPackage.skipPolicy?.maxSkipDays ?? 0,
            maxExtensionDays:
                selectedPackage.skipPolicy?.maxExtensionDays ?? 0,
            advanceNoticeDays:
                selectedPackage.skipPolicy?.advanceNoticeDays ?? 1,
        },

        skipUsage: {
            usedSkipDays: 0,
            extendedDays: 0,
        },

        paymentStatus: "pending",
        status: "pending",
    });

    // ======================================
    // UPDATE CUSTOMER SUBSCRIPTION HISTORY
    // ======================================

    try {
        const updateResult = await CustomerModel.updateOne(
            { _id: customer._id },
            {
                $addToSet: {
                    subscriptionHistory: subscription._id,
                },
            }
        );

        if (updateResult.matchedCount !== 1) {
            throw new Error("Customer history update failed.");
        }
    } catch (error) {
        // Roll back subscription if customer history update fails
        await Subscription.findByIdAndDelete(subscription._id);

        throw error;
    }

    // ======================================
    // RETURN SUBSCRIPTION
    // ======================================

    return subscription;
};

export default createCustomerSubscriptionService;