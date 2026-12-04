
import mongoose from "mongoose";

// Customer meal skip history
const skipHistorySchema = new mongoose.Schema(
    {
        date: {
            type: String,
            required: true,
        },

        requestedAt: {
            type: Date,
            default: Date.now,
        },

        status: {
            type: String,
            enum: ["skipped"],
            default: "skipped",
        },

        // Actual subscription extension applied for this skipped date
        extensionDays: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    {
        timestamps: false,
    }
);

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
                trim: true,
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
                min: 1,
            },

            price: {
                type: Number,
                required: true,
                min: 0,
            },
        },

        // Customer's selected food preference
        foodPreference: {
            type: String,
            enum: ["veg", "nonVeg"],
            required: true,
        },

        // Delivery address snapshot at subscription time
        // Independent of customer's saved addresses
        deliveryDetails: {
            fullName: {
                type: String,
                required: true,
                trim: true,
            },

            phone: {
                type: String,
                required: true,
                trim: true,
            },

            email: {
                type: String,
                default: "",
                trim: true,
            },

            houseNo: {
                type: String,
                required: true,
                trim: true,
            },

            street: {
                type: String,
                required: true,
                trim: true,
            },

            landmark: {
                type: String,
                default: "",
                trim: true,
            },

            addressType: {
                type: String,
                enum: ["Home", "Work", "Other"],
                required: true,
            },

            city: {
                type: String,
                required: true,
                trim: true,
            },

            state: {
                type: String,
                required: true,
                trim: true,
            },

            pincode: {
                type: String,
                required: true,
                trim: true,
            },

            instructions: {
                type: String,
                default: "",
                trim: true,
            },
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

            // Maximum skip days allowed for this subscription
            maxSkipDays: {
                type: Number,
                default: 0,
                min: 0,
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

        // Calendar: dates on which meals were skipped
        skippedDates: {
            type: [String],
            default: [],
        },

        // Complete history of successfully skipped meals
        skipHistory: {
            type: [skipHistorySchema],
            default: [],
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
