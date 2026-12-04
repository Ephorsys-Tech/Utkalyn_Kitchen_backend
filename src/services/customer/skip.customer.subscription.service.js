
import mongoose from "mongoose";
import Subscription from "../../model/subscription.model.js";
import ApiError from "../../utils/ApiError.js";

// Get today's date in Indian Standard Time
const getTodayInIndia = () => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());

    const values = {};

    parts.forEach((part) => {
        values[part.type] = part.value;
    });

    return `${values.year}-${values.month}-${values.day}`;
};

// Add days to YYYY-MM-DD without timezone shifting
const addDaysToDateString = (dateString, days) => {
    const [year, month, day] = dateString.split("-").map(Number);

    const date = new Date(Date.UTC(year, month - 1, day));

    date.setUTCDate(date.getUTCDate() + days);

    return date.toISOString().slice(0, 10);
};

// Validate strict YYYY-MM-DD date
const isValidDateString = (dateString) => {
    if (
        typeof dateString !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dateString)
    ) {
        return false;
    }

    const [year, month, day] = dateString.split("-").map(Number);

    const date = new Date(Date.UTC(year, month - 1, day));

    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
};

// Convert MongoDB date into Indian calendar date
const formatDateInIndia = (date) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date(date));

    const values = {};

    parts.forEach((part) => {
        values[part.type] = part.value;
    });

    return `${values.year}-${values.month}-${values.day}`;
};

// Convert YYYY-MM-DD into a UTC date
const dateStringToUTC = (dateString) => {
    const [year, month, day] = dateString.split("-").map(Number);

    return new Date(Date.UTC(year, month - 1, day));
};

const skipCustomerSubscriptionService = async ({
    customerId,
    subscriptionId,
    dates,
}) => {
    // 1. Validate customer ID
    if (!customerId || !mongoose.isValidObjectId(customerId)) {
        throw new ApiError(400, "Invalid customer ID.");
    }

    // 2. Validate subscription ID
    if (!subscriptionId || !mongoose.isValidObjectId(subscriptionId)) {
        throw new ApiError(400, "Invalid subscription ID.");
    }

    // 3. Validate dates array
    if (!Array.isArray(dates) || dates.length === 0) {
        throw new ApiError(
            400,
            "Please select at least one meal date to skip."
        );
    }

    // 4. Validate individual dates
    for (const date of dates) {
        if (!isValidDateString(date)) {
            throw new ApiError(
                400,
                `Invalid date format: ${date}. Use YYYY-MM-DD.`
            );
        }
    }

    // 5. Remove duplicate dates from request
    const uniqueDates = [...new Set(dates)];

    if (uniqueDates.length !== dates.length) {
        throw new ApiError(
            400,
            "Duplicate dates are not allowed."
        );
    }

    // 6. Fetch subscription belonging to this customer
    const subscription = await Subscription.findOne({
        _id: subscriptionId,
        customerId,
    });

    if (!subscription) {
        throw new ApiError(
            404,
            "Subscription not found."
        );
    }

    // 7. Check subscription status
    if (subscription.status !== "active") {
        throw new ApiError(
            400,
            "Meal skipping is allowed only for active subscriptions."
        );
    }

    // 8. Check payment status
    if (subscription.paymentStatus !== "paid") {
        throw new ApiError(
            400,
            "Your subscription payment is not completed."
        );
    }

    // 9. Check skip policy
    if (!subscription.skipPolicy?.allowed) {
        throw new ApiError(
            400,
            "Meal skipping is not allowed for this subscription."
        );
    }

    const maxSkipDays = subscription.skipPolicy.maxSkipDays || 0;
    const maxExtensionDays =
        subscription.skipPolicy.maxExtensionDays || 0;

    const usedSkipDays =
        subscription.skipUsage?.usedSkipDays || 0;

    const usedExtensionDays =
        subscription.skipUsage?.extendedDays || 0;

    const advanceNoticeDays =
        subscription.skipPolicy.advanceNoticeDays ?? 1;

    // 10. Check remaining skip allowance
    const remainingSkipDays = Math.max(
        0,
        maxSkipDays - usedSkipDays
    );

    if (uniqueDates.length > remainingSkipDays) {
        throw new ApiError(
            400,
            `You can skip only ${remainingSkipDays} more day(s).`
        );
    }

    // 11. Check remaining extension allowance
    const remainingExtensionDays = Math.max(
        0,
        maxExtensionDays - usedExtensionDays
    );

    // 12. Get date limits
    const today = getTodayInIndia();

    const earliestAllowedDate = addDaysToDateString(
        today,
        advanceNoticeDays
    );

    const subscriptionStartDate = formatDateInIndia(
        subscription.startDate
    );

    const subscriptionEndDate = formatDateInIndia(
        subscription.currentEndDate
    );

    // 13. Validate every requested date
    for (const date of uniqueDates) {
        if (date < earliestAllowedDate) {
            throw new ApiError(
                400,
                `You must request a meal skip at least ${advanceNoticeDays} day(s) in advance. Invalid date: ${date}.`
            );
        }

        if (
            date < subscriptionStartDate ||
            date > subscriptionEndDate
        ) {
            throw new ApiError(
                400,
                `Selected date ${date} is outside your subscription period.`
            );
        }

        if (subscription.skippedDates.includes(date)) {
            throw new ApiError(
                400,
                `Meal is already skipped for ${date}.`
            );
        }
    }

    // 14. Calculate actual extension days
    // Skip allowance and extension allowance are separate.
    // A skip can be accepted without an extension if extension
    // allowance has already been exhausted.
    const extensionDays = Math.min(
        uniqueDates.length,
        remainingExtensionDays
    );

    // 15. Calculate extension per skipped date
    let extensionDaysRemaining = extensionDays;

    const historyEntries = uniqueDates.map((date) => {
        const dateExtension =
            extensionDaysRemaining > 0 ? 1 : 0;

        if (dateExtension > 0) {
            extensionDaysRemaining--;
        }

        return {
            date,
            requestedAt: new Date(),
            status: "skipped",
            extensionDays: dateExtension,
        };
    });

    // 16. Save skipped dates
    subscription.skippedDates.push(...uniqueDates);

    // 17. Save complete skip history
    subscription.skipHistory.push(...historyEntries);

    // 18. Update skip usage
    subscription.skipUsage.usedSkipDays =
        usedSkipDays + uniqueDates.length;

    subscription.skipUsage.extendedDays =
        usedExtensionDays + extensionDays;

    // 19. Extend subscription end date
    if (extensionDays > 0) {
        const currentEndDate = formatDateInIndia(
            subscription.currentEndDate
        );

        const newEndDate = addDaysToDateString(
            currentEndDate,
            extensionDays
        );

        subscription.currentEndDate =
            dateStringToUTC(newEndDate);
    }

    // 20. Save subscription
    await subscription.save();

    // 21. Return updated subscription details
    return {
        success: true,
        message: "Meal skip request completed successfully.",

        subscription: {
            _id: subscription._id,
            status: subscription.status,

            startDate: subscription.startDate,
            originalEndDate: subscription.originalEndDate,
            currentEndDate: subscription.currentEndDate,

            skipPolicy: subscription.skipPolicy,

            skipUsage: subscription.skipUsage,

            skippedDates: subscription.skippedDates,

            skipHistory: subscription.skipHistory,
        },

        summary: {
            newlySkippedDays: uniqueDates.length,

            remainingSkipDays: Math.max(
                0,
                maxSkipDays -
                subscription.skipUsage.usedSkipDays
            ),

            extensionDays,

            remainingExtensionDays: Math.max(
                0,
                maxExtensionDays -
                subscription.skipUsage.extendedDays
            ),
        },
    };
};

export default skipCustomerSubscriptionService;
