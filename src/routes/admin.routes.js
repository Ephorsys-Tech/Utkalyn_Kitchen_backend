
import express from "express";

// ======================================
// ADMIN AUTH CONTROLLERS
// ======================================

import registerAdminController from "../controllers/admin/register.admin.controller.js";
import loginAdminController from "../controllers/admin/login.admin.controller.js";
import refreshTokenController from "../controllers/admin/refreshToken.controller.js";
import forgotPasswordController from "../controllers/admin/forgot.password.controller.js";
import verifyForgotOtpController from "../controllers/admin/verify.forgot.otp.controller.js";
import resetPasswordController from "../controllers/admin/reset.password.controller.js";
import logoutAdminController from "../controllers/admin/logout.admin.controller.js";

// ======================================
// MIDDLEWARE
// ======================================

import isAuthenticated from "../middlewares/isAuthenticated.js";

// ======================================
// ADMIN CUSTOMER CONTROLLERS
// ======================================

import getAdminCustomersController from "../controllers/admin/get.admin.customers.controller.js";
import getAdminCustomerDetailsController from "../controllers/admin/get.admin.customer.details.controller.js";
import updateAdminCustomerController from "../controllers/admin/update.admin.customer.controller.js";
import getAdminDashboardController from "../controllers/admin/get.admin.dashboard.controller.js";
import getAdminTodayMealsController from "../controllers/admin/get.admin.today.meals.controller.js";

// ======================================
// ADMIN SUBSCRIPTION REQUEST CONTROLLER
// ======================================

import adminSubscriptionRequestController from "../controllers/admin/adminSubscriptionRequest.controller.js";

const adminRoutes = express.Router();

// ======================================
// ADMIN REGISTER
// ======================================

adminRoutes.post("/register", registerAdminController);

// ======================================
// ADMIN LOGIN
// ======================================

adminRoutes.post("/login", loginAdminController);

// ======================================
// ADMIN REFRESH TOKEN
// ======================================

adminRoutes.post("/refresh-token", refreshTokenController);

// ======================================
// ADMIN PROFILE
// ======================================

adminRoutes.get("/profile", isAuthenticated, (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Profile retrieved successfully",
        admin: {
            id: req.admin._id,
            name: req.admin.name,
            email: req.admin.email,
            role: req.admin.role,
        },
    });
});

// ======================================
// ADMIN FORGOT PASSWORD
// ======================================

adminRoutes.post("/forgot-password", forgotPasswordController);

adminRoutes.post("/verify-forgot-otp", verifyForgotOtpController);

adminRoutes.post("/reset-password", resetPasswordController);

// ======================================
// ADMIN LOGOUT
// ======================================

adminRoutes.post(
    "/logout",
    isAuthenticated,
    logoutAdminController
);

// ======================================
// ADMIN CUSTOMER MANAGEMENT
// ======================================

// GET ALL CUSTOMERS
adminRoutes.get(
    "/customers",
    isAuthenticated,
    getAdminCustomersController
);

// GET CUSTOMER DETAILS
adminRoutes.get(
    "/customers/:customerId",
    isAuthenticated,
    getAdminCustomerDetailsController
);

// UPDATE CUSTOMER DETAILS
adminRoutes.patch(
    "/customers/:customerId",
    isAuthenticated,
    updateAdminCustomerController
);

// ======================================
// ADMIN DASHBOARD
// ======================================

adminRoutes.get(
    "/dashboard",
    isAuthenticated,
    getAdminDashboardController
);

// ======================================
// ADMIN TODAY MEALS
// ======================================

adminRoutes.get(
    "/today-meals",
    isAuthenticated,
    getAdminTodayMealsController
);

// ======================================
// ADMIN SUBSCRIPTION REQUEST MANAGEMENT
// ======================================

// GET ALL SUBSCRIPTION REQUESTS
adminRoutes.get(
    "/subscription-requests",
    isAuthenticated,
    adminSubscriptionRequestController
);

// GET SINGLE SUBSCRIPTION REQUEST
adminRoutes.get(
    "/subscription-requests/:id",
    isAuthenticated,
    adminSubscriptionRequestController
);

// CONTACT / VERIFY / DELIVERY / APPROVE / ALTERNATIVE / REJECT / PAYMENT REQUEST
adminRoutes.patch(
    "/subscription-requests/:id/:action",
    isAuthenticated,
    adminSubscriptionRequestController
);

export default adminRoutes;
