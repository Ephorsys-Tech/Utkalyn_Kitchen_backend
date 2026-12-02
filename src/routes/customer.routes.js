
import express from "express";

// ======================================
// CUSTOMER CONTROLLERS
// ======================================

import registerCustomerController from "../controllers/customer/register.customer.controller.js";
import verifyCustomerOtpController from "../controllers/customer/verify.customer.otp.controller.js";
import loginCustomerController from "../controllers/customer/login.customer.controller.js";

import forgotPasswordCustomerController from "../controllers/customer/forgot.password.customer.controller.js";
import verifyForgotOtpCustomerController from "../controllers/customer/verify.forgot.otp.customer.controller.js";
import resetPasswordCustomerController from "../controllers/customer/reset.password.customer.controller.js";

import logoutCustomerController from "../controllers/customer/logout.customer.controller.js";

import getCustomerProfileController from "../controllers/customer/get.customer.profile.controller.js";
import updateCustomerProfileController from "../controllers/customer/update.customer.profile.controller.js";
import uploadCustomerProfileImageController from "../controllers/customer/upload.customer.profile.image.controller.js";

// ======================================
// MIDDLEWARES
// ======================================

import customerAuth from "../middlewares/customerAuth.js";
import upload from "../middlewares/upload.middleware.js";

const customerRoutes = express.Router();

// ======================================
// CUSTOMER REGISTRATION
// ======================================

customerRoutes.post(
    "/register",
    registerCustomerController
);

// ======================================
// CUSTOMER OTP VERIFICATION
// ======================================

customerRoutes.post(
    "/verify-otp",
    verifyCustomerOtpController
);

// ======================================
// CUSTOMER LOGIN
// ======================================

customerRoutes.post(
    "/login",
    loginCustomerController
);

// ======================================
// CUSTOMER FORGOT PASSWORD
// ======================================

customerRoutes.post(
    "/forgot-password",
    forgotPasswordCustomerController
);

// ======================================
// CUSTOMER VERIFY FORGOT PASSWORD OTP
// ======================================

customerRoutes.post(
    "/verify-forgot-otp",
    verifyForgotOtpCustomerController
);

// ======================================
// CUSTOMER RESET PASSWORD
// ======================================

customerRoutes.post(
    "/reset-password",
    resetPasswordCustomerController
);

// ======================================
// CUSTOMER LOGOUT
// ======================================

customerRoutes.post(
    "/logout",
    customerAuth,
    logoutCustomerController
);

// ======================================
// CUSTOMER PROFILE
// ======================================

customerRoutes.get(
    "/profile",
    customerAuth,
    getCustomerProfileController
);

// ======================================
// CUSTOMER PROFILE UPDATE
// ======================================

customerRoutes.patch(
    "/profile",
    customerAuth,
    updateCustomerProfileController
);

// ======================================
// CUSTOMER PROFILE IMAGE UPLOAD
// ======================================

customerRoutes.patch(
    "/profile/image",
    customerAuth,
    upload.single("profileImage"),
    uploadCustomerProfileImageController
);

export default customerRoutes;
