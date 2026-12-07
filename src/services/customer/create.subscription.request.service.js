import mongoose from "mongoose";
import PackageModel from "../../model/package.model.js";
import ApiError from "../../utils/ApiError.js";
import CustomerModel from "../../model/customer.model.js";
import SubscriptionLead from "../../model/subscription.lead.model.js";

const createSubscriptionRequestService = async (
    customerId,
    requestData
) => {
    const {
        packageId,
        foodPreference,
        startDate,
        deliveryDetails,
    } = requestData;

    // 1. Validate customer
    if (!mongoose.isValidObjectId(customerId)) {
        throw new ApiError(400, "Invalid customer.");
    }

    const customer = await CustomerModel.findById(customerId);

    if (!customer) {
        throw new ApiError(404, "Customer not found.");
    }

    if (
        customer.accountStatus !== "active" ||
        !customer.isActive ||
        customer.isBlocked
    ) {
        throw new ApiError(
            403,
            "Your account is not eligible to submit a request."
        );
    }

    // 2. Validate package
    if (!mongoose.isValidObjectId(packageId)) {
        throw new ApiError(400, "Invalid package.");
    }

    const selectedPackage = await PackageModel.findOne({
        _id: packageId,
        isActive: true,
    });

    if (!selectedPackage) {
        throw new ApiError(
            404,
            "Selected package is unavailable."
        );
    }

    // 3. Validate food preference
    if (!["veg", "nonVeg"].includes(foodPreference)) {
        throw new ApiError(400, "Invalid food preference.");
    }

    // 4. Validate start date
    if (
        !startDate ||
        !/^\d{4}-\d{2}-\d{2}$/.test(startDate)
    ) {
        throw new ApiError(
            400,
            "Please provide a valid start date."
        );
    }

    const parsedDate = new Date(`${startDate}T00:00:00.000Z`);

    if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== startDate
    ) {
        throw new ApiError(400, "Invalid start date.");
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (parsedDate < today) {
        throw new ApiError(
            400,
            "Start date cannot be in the past."
        );
    }

    // 5. Validate delivery details
    if (!deliveryDetails) {
        throw new ApiError(
            400,
            "Delivery details are required."
        );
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

    if (
        !fullName?.trim() ||
        !phone?.trim() ||
        !houseNo?.trim() ||
        !street?.trim() ||
        !city?.trim() ||
        !state?.trim() ||
        !pincode?.trim()
    ) {
        throw new ApiError(
            400,
            "Please complete all required delivery details."
        );
    }

    const normalizedPhone = phone.replace(/\D/g, "").slice(-10);

    if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
        throw new ApiError(
            400,
            "Enter a valid 10-digit mobile number."
        );
    }

    if (!/^\d{6}$/.test(pincode.trim())) {
        throw new ApiError(
            400,
            "Enter a valid 6-digit PIN code."
        );
    }

    if (
        email?.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
        throw new ApiError(400, "Enter a valid email address.");
    }

    if (!["Home", "Work", "Other"].includes(addressType)) {
        throw new ApiError(400, "Invalid address type.");
    }

    // 6. Prevent duplicate active requests for same package
    const existingRequest = await SubscriptionLead.findOne({
        customer: customer._id,
        package: selectedPackage._id,
        status: {
            $nin: ["rejected", "converted"],
        },
    });

    if (existingRequest) {
        throw new ApiError(
            409,
            "You already have an active request for this package."
        );
    }

    // 7. Create lead — NO PAYMENT, NO SUBSCRIPTION
    const lead = await SubscriptionLead.create({
        customer: customer._id,

        package: selectedPackage._id,

        packageSnapshot: {
            name: selectedPackage.name,
            planType: selectedPackage.planType,
            mealPreference: selectedPackage.mealPreference,
            durationDays: selectedPackage.durationDays,
            price: selectedPackage.price,
            currency: selectedPackage.currency || "INR",
        },

        foodPreference,

        startDate,

        requestedDeliveryDetails: {
            fullName: fullName.trim(),
            phone: normalizedPhone,
            email: email?.trim().toLowerCase() || "",
            houseNo: houseNo.trim(),
            street: street.trim(),
            landmark: landmark?.trim() || "",
            addressType,
            city: city.trim(),
            state: state.trim(),
            pincode: pincode.trim(),
            instructions: instructions?.trim() || "",
        },

        status: "new_lead",
        deliveryFeasibility: "pending",
    });

    return lead;
};

export default createSubscriptionRequestService;