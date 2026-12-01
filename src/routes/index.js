import express from "express";
import adminRoutes from "./admin.routes.js";
import customerRoutes from "./customer.routes.js";


const router = express.Router();

router.use("/admin", adminRoutes);
router.use("/customer", customerRoutes);

export default router;
