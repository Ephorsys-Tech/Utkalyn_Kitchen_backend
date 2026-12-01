
import express from "express";

import registerCustomerController from "../controllers/customer/register.customer.controller.js";
import verifyCustomerOtpController from "../controllers/customer/verify.customer.otp.controller.js";
import loginCustomerController from "../controllers/customer/login.customer.controller.js";

import forgotPasswordCustomerController from "../controllers/customer/forgot.password.customer.controller.js";
import verifyForgotOtpCustomerController from "../controllers/customer/verify.forgot.otp.customer.controller.js";
import resetPasswordCustomerController from "../controllers/customer/reset.password.customer.controller.js";
import customerAuth from "../middlewares/customerAuth.js";
import logoutCustomerController from "../controllers/customer/logout.customer.controller.js";

const customerRoutes = express.Router();

// ======================================
// CUSTOMER REGISTRATION
// ======================================

customerRoutes.post("/register", registerCustomerController);

// ======================================
// CUSTOMER OTP VERIFICATION
// ======================================

customerRoutes.post("/verify-otp", verifyCustomerOtpController);

// ======================================
// CUSTOMER LOGIN
// ======================================

customerRoutes.post("/login", loginCustomerController);

// ======================================
// CUSTOMER FORGOT PASSWORD
// ======================================

customerRoutes.post("/forgot-password", forgotPasswordCustomerController);

// ======================================
// VERIFY FORGOT PASSWORD OTP
// ======================================

customerRoutes.post("/verify-forgot-otp", verifyForgotOtpCustomerController);

// ======================================
// CUSTOMER RESET PASSWORD
// ======================================

customerRoutes.post("/reset-password", resetPasswordCustomerController);

// ======================================
// CUSTOMER LOGOUT
// ======================================

customerRoutes.post(
    '/logout',
    customerAuth,
    logoutCustomerController
)

export default customerRoutes;
