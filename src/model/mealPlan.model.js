
import mongoose from "mongoose";

// Individual food item schema
const foodItemSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Food name is required"],
            trim: true,
        },

        description: {
            type: String,
            default: "",
            trim: true,
        },

        // Exactly one image per food item
        image: {
            url: {
                type: String,
                required: [true, "Food image is required"],
                trim: true,
            },

            publicId: {
                type: String,
                required: [true, "Image public ID is required"],
                trim: true,
            },
        },

        isAvailable: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

// Weekly meal plan schema
const mealPlanSchema = new mongoose.Schema(
    {
        // Veg or Non-Veg weekly schedule
        foodPreference: {
            type: String,
            enum: ["veg", "nonVeg"],
            required: [true, "Food preference is required"],
        },

        // Day of the week
        dayOfWeek: {
            type: String,
            enum: [
                "Sunday",
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
            ],
            required: [true, "Day of week is required"],
        },

        // Lunch and Dinner menus
        meals: {
            lunch: {
                type: [foodItemSchema],
                default: [],
            },

            dinner: {
                type: [foodItemSchema],
                default: [],
            },
        },

        // Menu publication status
        status: {
            type: String,
            enum: ["draft", "published", "archived"],
            default: "draft",
            index: true,
        },

        publishedAt: {
            type: Date,
            default: null,
        },

        // Admin tracking
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Admin",
            required: true,
        },

        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Admin",
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// One Veg and one Non-Veg menu per weekday
mealPlanSchema.index(
    {
        foodPreference: 1,
        dayOfWeek: 1,
    },
    {
        unique: true,
    }
);

const MealPlan = mongoose.model("MealPlan", mealPlanSchema);

export default MealPlan;
