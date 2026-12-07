
import mongoose from "mongoose";

const subscriptionLeadSchema = new mongoose.Schema(
    {
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            required: true,
            index: true,
        },

        package: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Package",
            required: true,
        },

        packageSnapshot: {
            name: {
                type: String,
                required: true,
                trim: true,
            },
            planType: {
                type: String,
                required: true,
            },
            mealPreference: {
                type: String,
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
            currency: {
                type: String,
                default: "INR",
            },
        },

        foodPreference: {
            type: String,
            enum: ["veg", "nonVeg"],
            required: true,
        },

        startDate: {
            type: String,
            required: true,
        },

        // Details submitted by customer
        requestedDeliveryDetails: {
            fullName: { type: String, required: true, trim: true },
            phone: { type: String, required: true, trim: true },
            email: { type: String, trim: true, lowercase: true },
            houseNo: { type: String, required: true, trim: true },
            street: { type: String, required: true, trim: true },
            landmark: { type: String, trim: true, default: "" },
            addressType: {
                type: String,
                enum: ["Home", "Work", "Other"],
                default: "Home",
            },
            city: { type: String, required: true, trim: true },
            state: { type: String, required: true, trim: true },
            pincode: { type: String, required: true, trim: true },
            instructions: { type: String, trim: true, default: "" },
        },

        // Details verified/edited by admin
        verifiedDeliveryDetails: {
            fullName: String,
            phone: String,
            email: String,
            houseNo: String,
            street: String,
            landmark: String,
            addressType: {
                type: String,
                enum: ["Home", "Work", "Other"],
            },
            city: String,
            state: String,
            pincode: String,
            instructions: String,
        },

        verifiedPackage: {
            packageId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Package",
            },
            packageName: String,
            price: Number,
            durationDays: Number,
        },

        status: {
            type: String,
            enum: [
                "new_lead",
                "contact_pending",
                "verification_in_progress",
                "details_updated",
                "delivery_feasibility_pending",
                "approved",
                "alternative_suggested",
                "rejected",
                "payment_requested",
                "payment_completed",
                "converted",
            ],
            default: "new_lead",
            index: true,
        },

        deliveryFeasibility: {
            type: String,
            enum: ["pending", "possible", "not_possible"],
            default: "pending",
        },

        assignedAdmin: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Admin",
            default: null,
        },

        adminRemarks: {
            type: String,
            trim: true,
            default: "",
        },

        rejectionReason: {
            type: String,
            trim: true,
            default: "",
        },

        alternativeSuggestion: {
            packageId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Package",
                default: null,
            },
            packageName: {
                type: String,
                default: "",
            },
            suggestedLocation: {
                type: String,
                default: "",
            },
            remarks: {
                type: String,
                default: "",
            },
        },

        paymentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Payment",
            default: null,
        },

        subscriptionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subscription",
            default: null,
        },

        contactedAt: {
            type: Date,
            default: null,
        },

        approvedAt: {
            type: Date,
            default: null,
        },

        paymentRequestedAt: {
            type: Date,
            default: null,
        },

        convertedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// Customer request history
subscriptionLeadSchema.index({
    customer: 1,
    createdAt: -1,
});

// Admin lead management
subscriptionLeadSchema.index({
    status: 1,
    createdAt: -1,
});

const SubscriptionLead =
    mongoose.models.SubscriptionLead ||
    mongoose.model("SubscriptionLead", subscriptionLeadSchema);

export default SubscriptionLead;
