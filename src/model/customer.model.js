
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const customerSchema = new mongoose.Schema(
    {
        // ======================================
        // CUSTOMER ID
        // ======================================

        customerId: {
            type: String,
            required: true,
            unique: true,
            immutable: true,
            trim: true,
        },

        // ======================================
        // BASIC CUSTOMER INFORMATION
        // ======================================

        fullName: {
            type: String,
            required: [true, "Customer Name is Required"],
            trim: true,
        },

        email: {
            type: String,
            required: [true, "Customer Email is Required"],
            unique: true,
            lowercase: true,
            trim: true,
        },

        phone: {
            type: String,
            required: [true, "Customer Phone Number is Required"],
            unique: true,
            trim: true,
        },

        altPhone: {
            type: String,
            default: null,
            trim: true,
        },

        password: {
            type: String,
            required: [true, "Password is Required"],
            minlength: 8,
            select: false,
        },

        // ======================================
        // CUSTOMER PROFILE IMAGE
        // ======================================

        profileImage: {
            url: {
                type: String,
                default: null,
            },
            publicId: {
                type: String,
                default: null,
            },
        },

        // ======================================
        // REGISTERED CUSTOMER ADDRESS
        // ======================================

        address: {
            houseNo: {
                type: String,
                required: [true, "House Number is Required"],
                trim: true,
            },

            street: {
                type: String,
                required: [true, "Street Address is Required"],
                trim: true,
            },

            landmark: {
                type: String,
                default: "",
                trim: true,
            },

            city: {
                type: String,
                required: [true, "City is Required"],
                trim: true,
            },

            state: {
                type: String,
                required: [true, "State is Required"],
                trim: true,
            },

            pincode: {
                type: String,
                required: [true, "Pincode is Required"],
                trim: true,
            },

            addressType: {
                type: String,
                enum: ["Home", "Work", "Other"],
                default: "Home",
            },

            instructions: {
                type: String,
                default: "",
                trim: true,
            },
        },

        // ======================================
        // ADDITIONAL SAVED CUSTOMER ADDRESSES
        // ======================================

        savedAddresses: [
            {
                label: {
                    type: String,
                    enum: ["Home", "Work", "Other"],
                    default: "Other",
                },

                houseNo: {
                    type: String,
                    required: [true, "House Number is Required"],
                    trim: true,
                },

                street: {
                    type: String,
                    required: [true, "Street Address is Required"],
                    trim: true,
                },

                landmark: {
                    type: String,
                    default: "",
                    trim: true,
                },

                city: {
                    type: String,
                    required: [true, "City is Required"],
                    trim: true,
                },

                state: {
                    type: String,
                    required: [true, "State is Required"],
                    trim: true,
                },

                pincode: {
                    type: String,
                    required: [true, "Pincode is Required"],
                    trim: true,
                },

                instructions: {
                    type: String,
                    default: "",
                    trim: true,
                },

                createdAt: {
                    type: Date,
                    default: Date.now,
                },
            },
        ],

        // ======================================
        // CUSTOMER VERIFICATION
        // ======================================

        isPhoneVerified: {
            type: Boolean,
            default: false,
        },

        isEmailVerified: {
            type: Boolean,
            default: false,
        },

        verifiedVia: {
            type: String,
            enum: ["phone", null],
            default: null,
        },

        // ======================================
        // APITXT OTP MANAGEMENT
        // ======================================

        otpHash: {
            type: String,
            default: null,
            select: false,
        },

        otpExpiresAt: {
            type: Date,
            default: null,
            select: false,
        },

        otpAttempts: {
            type: Number,
            default: 0,
            min: 0,
        },

        otpLastSentAt: {
            type: Date,
            default: null,
        },

        // ======================================
        // ACCOUNT STATUS
        // ======================================

        accountStatus: {
            type: String,
            enum: ["pending", "active", "blocked", "suspended"],
            default: "pending",
        },

        isActive: {
            type: Boolean,
            default: false,
        },

        isBlocked: {
            type: Boolean,
            default: false,
        },

        // ======================================
        // SUBSCRIPTION MANAGEMENT
        // ======================================

        currentSubscription: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subscription",
            default: null,
        },

        subscriptionHistory: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Subscription",
            },
        ],

        // ======================================
        // TOKEN MANAGEMENT
        // ======================================

        tokenVersion: {
            type: Number,
            default: 0,
        },

        // ======================================
        // SECURITY TRACKING
        // ======================================

        lastLogin: {
            type: Date,
            default: null,
        },

        lastLoginIP: {
            type: String,
            default: null,
        },

        passwordChangedAt: {
            type: Date,
            default: null,
        },

        // ======================================
        // PASSWORD RESET MANAGEMENT
        // ======================================

        passwordResetTokenHash: {
            type: String,
            default: null,
            select: false,
        },

        passwordResetTokenExpire: {
            type: Date,
            default: null,
            select: false,
        },

        // ======================================
        // NOTIFICATION PREFERENCES
        // ======================================

        notificationPreferences: {
            email: {
                type: Boolean,
                default: true,
            },

            sms: {
                type: Boolean,
                default: true,
            },
        },
    },
    {
        timestamps: true,
    }
);

// ======================================
// HASH PASSWORD BEFORE SAVE
// ======================================

customerSchema.pre("save", async function () {
    if (!this.isModified("password")) return;

    this.password = await bcrypt.hash(this.password, 10);
});

// ======================================
// COMPARE PASSWORD
// ======================================

customerSchema.methods.comparePassword = async function (password) {
    return await bcrypt.compare(password, this.password);
};

// ======================================
// CUSTOMER MODEL
// ======================================

const CustomerModel = mongoose.model("Customer", customerSchema);

export default CustomerModel;
