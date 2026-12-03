
import {
    uploadMealImageService,
    createMealPlanService,
    getAllMealPlansService,
    getSingleMealPlanService,
    updateMealPlanService,
    publishMealPlanService,
    unpublishMealPlanService,
    deleteMealPlanService,
} from "../../services/mealPlan/mealPlan.service.js";

// Upload one food image
const uploadMealImageController = async (req, res) => {
    try {
        const image = await uploadMealImageService(req.file);

        return res.status(201).json({
            success: true,
            message: "Food image uploaded successfully",
            data: image,
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// Create weekly meal plan
const createMealPlanController = async (req, res) => {
    try {
        const { foodPreference, dayOfWeek, meals } = req.body;

        if (!foodPreference || !dayOfWeek || !meals) {
            return res.status(400).json({
                success: false,
                message: "Food preference, day and meals are required",
            });
        }

        if (!["veg", "nonVeg"].includes(foodPreference)) {
            return res.status(400).json({
                success: false,
                message: "Invalid food preference",
            });
        }

        const validDays = [
            "Sunday",
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
        ];

        if (!validDays.includes(dayOfWeek)) {
            return res.status(400).json({
                success: false,
                message: "Invalid day of week",
            });
        }

        const mealPlan = await createMealPlanService(
            { foodPreference, dayOfWeek, meals },
            req.admin._id
        );

        return res.status(201).json({
            success: true,
            message: "Meal plan created successfully",
            data: mealPlan,
        });
    } catch (error) {
        const status = error.code === 11000 ? 409 : 400;

        return res.status(status).json({
            success: false,
            message: error.message,
        });
    }
};

// Get all meal plans
const getAllMealPlansController = async (req, res) => {
    try {
        const mealPlans = await getAllMealPlansService(req.query);

        return res.status(200).json({
            success: true,
            message: "Meal plans fetched successfully",
            data: mealPlans,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// Get menu by weekday and food preference
const getSingleMealPlanController = async (req, res) => {
    try {
        const { foodPreference, dayOfWeek } = req.params;

        const mealPlan = await getSingleMealPlanService(
            foodPreference,
            dayOfWeek
        );

        return res.status(200).json({
            success: true,
            message: "Meal plan fetched successfully",
            data: mealPlan,
        });
    } catch (error) {
        return res.status(404).json({
            success: false,
            message: error.message,
        });
    }
};

// Update meal plan
const updateMealPlanController = async (req, res) => {
    try {
        const mealPlan = await updateMealPlanService(
            req.params.id,
            req.body,
            req.admin._id
        );

        return res.status(200).json({
            success: true,
            message: "Meal plan updated successfully",
            data: mealPlan,
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// Publish
const publishMealPlanController = async (req, res) => {
    try {
        const mealPlan = await publishMealPlanService(
            req.params.id,
            req.admin._id
        );

        return res.status(200).json({
            success: true,
            message: "Meal plan published successfully",
            data: mealPlan,
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// Unpublish
const unpublishMealPlanController = async (req, res) => {
    try {
        const mealPlan = await unpublishMealPlanService(
            req.params.id,
            req.admin._id
        );

        return res.status(200).json({
            success: true,
            message: "Meal plan unpublished successfully",
            data: mealPlan,
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// Archive
const deleteMealPlanController = async (req, res) => {
    try {
        await deleteMealPlanService(
            req.params.id,
            req.admin._id
        );

        return res.status(200).json({
            success: true,
            message: "Meal plan archived successfully",
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

export {
    uploadMealImageController,
    createMealPlanController,
    getAllMealPlansController,
    getSingleMealPlanController,
    updateMealPlanController,
    publishMealPlanController,
    unpublishMealPlanController,
    deleteMealPlanController,
};
