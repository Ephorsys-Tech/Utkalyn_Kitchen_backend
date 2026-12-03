
import mongoose from "mongoose";

const mealActionSchema = new mongoose.Schema(
    {
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            required: true,
            index: true,
        },

        subscriptionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subscription",
            required: true,
            index: true,
        },

        // The service date being skipped
        serviceDate: {
            type: Date,
            required: true,
        },

        // Meals covered by the customer's package
        skippedMeals: {
            type: [String],
            enum: ["lunch", "dinner"],
            required: true,
        },

        // Always a full-day skip
        actionType: {
            type: String,
            enum: ["full_day_skip"],
            default: "full_day_skip",
        },


        status: {
            type: String,
            enum: ["approved", "rejected", "cancelled"],
            default: "approved",
            index: true,
        },

        requestedAt: {
            type: Date,
            default: Date.now,
        },

        processedAt: {
            type: Date,
            default: Date.now,
        },
        // Whether this skip counts toward subscription extension
        extensionEligible: {
            type: Boolean,
            default: false,
        },

        extensionDaysAwarded: {
            type: Number,
            default: 0,
            min: 0,
            max: 1,
        },

        // Admin who reviewed the request, if applicable
        processedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Admin",
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// Prevent duplicate skip requests for the same subscription date
mealActionSchema.index(
    {
        subscriptionId: 1,
        serviceDate: 1,
    },
    {
        unique: true,
    }
);

// Customer's skip history
mealActionSchema.index({
    customerId: 1,
    serviceDate: -1,
});

const MealAction = mongoose.model(
    "MealAction",
    mealActionSchema
);

export default MealAction;
