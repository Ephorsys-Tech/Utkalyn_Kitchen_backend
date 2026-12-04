
import express from "express";

import {
    uploadMealImageController,
    createMealPlanController,
    getAllMealPlansController,
    getSingleMealPlanController,
    updateMealPlanController,
    publishMealPlanController,
    unpublishMealPlanController,
    deleteMealPlanController,
} from "../controllers/mealPlan/mealPlan.controller.js";

import isAuthenticated from "../middlewares/isAuthenticated.js";
import mealImageUpload from "../middlewares/mealImageUpload.js";

const mealPlanRoutes = express.Router();

// Public APIs
mealPlanRoutes.get("/", getAllMealPlansController);

mealPlanRoutes.get(
    "/:foodPreference/:dayOfWeek",
    getSingleMealPlanController
);

// Admin protected APIs
mealPlanRoutes.post(
    "/upload-image",
    isAuthenticated,
    mealImageUpload.single("image"),
    uploadMealImageController
);

mealPlanRoutes.post(
    "/",
    isAuthenticated,
    createMealPlanController
);

mealPlanRoutes.patch(
    "/:id",
    isAuthenticated,
    updateMealPlanController
);

mealPlanRoutes.patch(
    "/:id/publish",
    isAuthenticated,
    publishMealPlanController
);

mealPlanRoutes.patch(
    "/:id/unpublish",
    isAuthenticated,
    unpublishMealPlanController
);

mealPlanRoutes.delete(
    "/:id",
    isAuthenticated,
    deleteMealPlanController
);

export default mealPlanRoutes;
