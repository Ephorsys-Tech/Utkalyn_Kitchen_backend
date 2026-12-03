
import mongoose from "mongoose";

const subscriptionSchema = new mongoose.Schema(
    {
        // Customer who purchased this subscription
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            required: true,
            index: true,
        },

        // Original package reference
        packageId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Package",
            required: true,
        },

        // Keep package details as a snapshot
        // so future package edits don't change old subscriptions
        packageSnapshot: {
            name: {
                type: String,
                required: true,
            },

            planType: {
                type: String,
                enum: ["trial", "weekly", "monthly"],
                required: true,
            },

            mealPreference: {
                type: String,
                enum: ["both", "lunch", "dinner"],
                required: true,
            },

            durationDays: {
                type: Number,
                required: true,
            },

            price: {
                type: Number,
                required: true,
            },
        },

        // Customer's selected food preference
        foodPreference: {
            type: String,
            enum: ["veg", "nonVeg"],
            required: true,
        },

        // Subscription dates
        startDate: {
            type: Date,
            required: true,
        },

        originalEndDate: {
            type: Date,
            required: true,
        },

        currentEndDate: {
            type: Date,
            required: true,
        },

        // Service day tracking
        totalServiceDays: {
            type: Number,
            required: true,
            min: 1,
        },

        completedServiceDays: {
            type: Number,
            default: 0,
            min: 0,
        },

        remainingServiceDays: {
            type: Number,
            required: true,
            min: 0,
        },

        // Skip policy copied at purchase time
        skipPolicy: {
            allowed: {
                type: Boolean,
                default: false,
            },

            // null means unlimited skip days
            maxSkipDays: {
                type: Number,
                default: 0,
            },

            maxExtensionDays: {
                type: Number,
                default: 0,
            },

            advanceNoticeDays: {
                type: Number,
                default: 1,
            },
        },

        // Skip usage tracking
        skipUsage: {
            usedSkipDays: {
                type: Number,
                default: 0,
                min: 0,
            },

            extendedDays: {
                type: Number,
                default: 0,
                min: 0,
            },
        },

        // Payment reference
        paymentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Payment",
            default: null,
        },

        paymentStatus: {
            type: String,
            enum: [
                "pending",
                "paid",
                "failed",
                "refunded",
                "partially_refunded",
            ],
            default: "pending",
        },

        // Subscription status
        status: {
            type: String,
            enum: [
                "pending",
                "active",
                "paused",
                "completed",
                "cancelled",
                "expired",
            ],
            default: "pending",
            index: true,
        },

        activatedAt: {
            type: Date,
            default: null,
        },

        pausedAt: {
            type: Date,
            default: null,
        },

        resumedAt: {
            type: Date,
            default: null,
        },

        cancelledAt: {
            type: Date,
            default: null,
        },

        cancellationReason: {
            type: String,
            default: "",
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

// Useful indexes for customer subscription history
subscriptionSchema.index({
    customerId: 1,
    createdAt: -1,
});

subscriptionSchema.index({
    customerId: 1,
    status: 1,
});

subscriptionSchema.index({
    currentEndDate: 1,
    status: 1,
});

const Subscription = mongoose.model(
    "Subscription",
    subscriptionSchema
);

export default Subscription;
