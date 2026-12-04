
import mongoose from "mongoose";

const packageSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Package name is required"],
            trim: true,
        },

        slug: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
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

        description: {
            type: String,
            trim: true,
            default: "",
        },

        durationDays: {
            type: Number,
            required: true,
        },

        price: {
            type: Number,
            required: [true, "Package price is required"],
            min: [0, "Price cannot be negative"],
        },

        currency: {
            type: String,
            default: "INR",
        },

        image: {
            url: {
                type: String,
                default: "",
            },
            publicId: {
                type: String,
                default: "",
            },
        },

        skipPolicy: {
            allowed: {
                type: Boolean,
                default: false,
            },

            maxSkipDays: {
                type: Number,
                default: 0,
                min: 0,
            },

            maxExtensionDays: {
                type: Number,
                default: 0,
                min: 0,
            },

            advanceNoticeDays: {
                type: Number,
                default: 1,
                min: 0,
            },
        },

        features: {
            type: [String],
            default: [],
        },

        isActive: {
            type: Boolean,
            default: true,
        },

        sortOrder: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

// Automatically assign duration and skip rules
packageSchema.pre("validate", function () {
    const policies = {
        trial: {
            durationDays: 7,
            allowed: false,
            maxSkipDays: 0,
            maxExtensionDays: 0,
        },

        weekly: {
            durationDays: 7,
            allowed: true,
            maxSkipDays: 1,
            maxExtensionDays: 1,
        },

        monthly: {
            durationDays: 30,
            allowed: true,
            maxSkipDays: 5,
            maxExtensionDays: 5,
        },
    };

    const policy = policies[this.planType];

    if (policy) {
        this.durationDays = policy.durationDays;

        this.skipPolicy = {
            allowed: policy.allowed,
            maxSkipDays: policy.maxSkipDays,
            maxExtensionDays: policy.maxExtensionDays,
            advanceNoticeDays: 1,
        };
    }
});

const Package = mongoose.model("Package", packageSchema);

export default Package;
