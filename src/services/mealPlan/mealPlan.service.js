
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";

import { Readable } from "stream";
import MealPlan from "../../model/mealPlan.model.js";

const uploadImageToCloudinary = (buffer) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "utkalyn-kitchen/meals",
                resource_type: "image",
            },
            (error, result) => {
                if (error) return reject(error);
                resolve({
                    url: result.secure_url,
                    publicId: result.public_id,
                });
            }
        );

        Readable.from(buffer).pipe(stream);
    });
};

const deleteCloudinaryImage = async (publicId) => {
    if (!publicId) return;

    await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
    });
};

const uploadMealImageService = async (file) => {
    if (!file) {
        throw new Error("Food image is required");
    }

    return await uploadImageToCloudinary(file.buffer);
};

// Create weekly meal plan
const createMealPlanService = async (payload, adminId) => {
    const { foodPreference, dayOfWeek, meals } = payload;

    const existing = await MealPlan.findOne({
        foodPreference,
        dayOfWeek,
    });

    if (existing) {
        throw new Error("Meal plan already exists for this day and preference");
    }

    return await MealPlan.create({
        foodPreference,
        dayOfWeek,
        meals,
        status: "draft",
        createdBy: adminId,
    });
};

// Get all meal plans
const getAllMealPlansService = async (filters = {}) => {
    const query = {};

    if (filters.foodPreference) {
        query.foodPreference = filters.foodPreference;
    }

    if (filters.dayOfWeek) {
        query.dayOfWeek = filters.dayOfWeek;
    }

    if (filters.status) {
        query.status = filters.status;
    } else {
        query.status = { $ne: "archived" };
    }

    return await MealPlan.find(query)
        .sort({ foodPreference: 1 })
        .lean();
};

// Get one meal plan
const getSingleMealPlanService = async (
    foodPreference,
    dayOfWeek
) => {
    const mealPlan = await MealPlan.findOne({
        foodPreference,
        dayOfWeek,
        status: { $ne: "archived" },
    });

    if (!mealPlan) {
        throw new Error("Meal plan not found");
    }

    return mealPlan;
};

// Update meal plan
const updateMealPlanService = async (
    id,
    payload,
    adminId
) => {
    if (!mongoose.isValidObjectId(id)) {
        throw new Error("Invalid meal plan ID");
    }

    const mealPlan = await MealPlan.findById(id);

    if (!mealPlan || mealPlan.status === "archived") {
        throw new Error("Meal plan not found");
    }

    if (payload.meals !== undefined) {
        mealPlan.meals = payload.meals;
    }

    if (payload.status !== undefined) {
        mealPlan.status = payload.status;

        mealPlan.publishedAt =
            payload.status === "published"
                ? new Date()
                : null;
    }

    mealPlan.updatedBy = adminId;

    await mealPlan.save();

    return mealPlan;
};

// Publish meal plan
const publishMealPlanService = async (id, adminId) => {
    if (!mongoose.isValidObjectId(id)) {
        throw new Error("Invalid meal plan ID");
    }

    const mealPlan = await MealPlan.findById(id);

    if (!mealPlan || mealPlan.status === "archived") {
        throw new Error("Meal plan not found");
    }

    mealPlan.status = "published";
    mealPlan.publishedAt = new Date();
    mealPlan.updatedBy = adminId;

    await mealPlan.save();

    return mealPlan;
};

// Unpublish meal plan
const unpublishMealPlanService = async (id, adminId) => {
    if (!mongoose.isValidObjectId(id)) {
        throw new Error("Invalid meal plan ID");
    }

    const mealPlan = await MealPlan.findById(id);

    if (!mealPlan || mealPlan.status === "archived") {
        throw new Error("Meal plan not found");
    }

    mealPlan.status = "draft";
    mealPlan.publishedAt = null;
    mealPlan.updatedBy = adminId;

    await mealPlan.save();

    return mealPlan;
};

// Archive meal plan and remove its images from Cloudinary
const deleteMealPlanService = async (id, adminId) => {
    if (!mongoose.isValidObjectId(id)) {
        throw new Error("Invalid meal plan ID");
    }

    const mealPlan = await MealPlan.findById(id);

    if (!mealPlan || mealPlan.status === "archived") {
        throw new Error("Meal plan not found");
    }

    // Preserve the menu record; do not delete historical data.
    mealPlan.status = "archived";
    mealPlan.updatedBy = adminId;

    await mealPlan.save();

    // Keep images in Cloudinary for historical references.
    return mealPlan;
};

export {
    uploadMealImageService,
    createMealPlanService,
    getAllMealPlansService,
    getSingleMealPlanService,
    updateMealPlanService,
    publishMealPlanService,
    unpublishMealPlanService,
    deleteMealPlanService,
};
