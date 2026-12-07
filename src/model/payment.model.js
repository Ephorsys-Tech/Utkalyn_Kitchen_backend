import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
    {
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            required: true,
            index: true,
        },

        // Null for the existing normal checkout flow.
        subscriptionRequestId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SubscriptionLead",
            default: null,
            index: true,
        },

        subscriptionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subscription",
            default: null,
            index: true,
        },

        packageId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Package",
            required: true,
        },

        packageSnapshot: {
            name: { type: String, required: true },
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
            price: {
                type: Number,
                min: 0,
                default: null,
            },
            durationDays: {
                type: Number,
                min: 1,
                default: null,
            },
        },

        checkoutSnapshot: {
            foodPreference: {
                type: String,
                enum: ["veg", "nonVeg"],
                required: true,
            },
            startDate: {
                type: String,
                required: true,
            },
            deliveryDetails: {
                fullName: { type: String, required: true },
                phone: { type: String, required: true },
                email: { type: String, default: "" },
                houseNo: { type: String, required: true },
                street: { type: String, required: true },
                landmark: { type: String, default: "" },
                addressType: {
                    type: String,
                    enum: ["Home", "Work", "Other"],
                    required: true,
                },
                city: { type: String, required: true },
                state: { type: String, required: true },
                pincode: { type: String, required: true },
                instructions: { type: String, default: "" },
            },
        },

        amount: {
            type: Number,
            required: true,
            min: 0,
        },

        currency: {
            type: String,
            default: "INR",
        },

        paymentGateway: {
            type: String,
            enum: ["razorpay"],
            default: "razorpay",
        },

        razorpayOrderId: {
            type: String,
            unique: true,
            sparse: true,
        },

        razorpayPaymentId: {
            type: String,
            unique: true,
            sparse: true,
        },

        paymentSignature: {
            type: String,
            select: false,
        },

        paymentMethod: {
            type: String,
            default: "",
        },

        status: {
            type: String,
            enum: [
                "created",
                "pending",
                "paid",
                "failed",
                "refunded",
                "partially_refunded",
            ],
            default: "created",
            index: true,
        },

        paidAt: {
            type: Date,
            default: null,
        },

        failedAt: {
            type: Date,
            default: null,
        },

        failureReason: {
            type: String,
            default: "",
        },

        refund: {
            refundId: {
                type: String,
                default: null,
            },
            amount: {
                type: Number,
                default: 0,
                min: 0,
            },
            status: {
                type: String,
                enum: [
                    "not_requested",
                    "pending",
                    "processed",
                    "failed",
                ],
                default: "not_requested",
            },
            refundedAt: {
                type: Date,
                default: null,
            },
        },

        receiptNumber: {
            type: String,
            unique: true,
            sparse: true,
        },
    },
    {
        timestamps: true,
    }
);

paymentSchema.index({
    customerId: 1,
    createdAt: -1,
});

paymentSchema.index({
    subscriptionId: 1,
    status: 1,
});

paymentSchema.index({
    subscriptionRequestId: 1,
    customerId: 1,
});

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;