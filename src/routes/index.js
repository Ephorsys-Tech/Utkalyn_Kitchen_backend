import express from "express";
import adminRoutes from "./admin.routes.js";
import customerRoutes from "./customer.routes.js";
import packageRoutes from "./package.routes.js";
import mealPlanRoutes from "./mealPlan.routes.js";


const router = express.Router();

router.use("/admin", adminRoutes);
router.use("/customer", customerRoutes);
router.use("/packages", packageRoutes);
router.use("/meal-plans", mealPlanRoutes);

export default router;
