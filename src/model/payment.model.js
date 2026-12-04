
import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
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
            default: null,
            index: true,
        },

        packageId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Package",
            required: true,
        },

        // Package details at the time of payment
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

        // Razorpay Order ID
        razorpayOrderId: {
            type: String,
            unique: true,
            sparse: true,
        },

        // Razorpay Payment ID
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

        // Refund tracking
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

// Customer payment history
paymentSchema.index({
    customerId: 1,
    createdAt: -1,
});

// Subscription payment history
paymentSchema.index({
    subscriptionId: 1,
    status: 1,
});

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
