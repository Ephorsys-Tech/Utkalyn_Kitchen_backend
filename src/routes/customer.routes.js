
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
import addCustomerAddressController from "../controllers/customer/add.customer.address.controller.js";
import createCustomerSubscriptionController from "../controllers/customer/create.customer.subscription.controller.js";
import createCustomerPaymentController from "../controllers/customer/create.customer.payment.controller.js";
import verifyCustomerPaymentController from "../controllers/customer/verify.customer.payment.controller.js";
import skipCustomerSubscriptionController from "../controllers/customer/skip.customer.subscription.controller.js";
import getCustomerPaymentHistoryController from "../controllers/customer/get.customer.payment.history.controller.js";
import getAllCustomerSubscriptionsController from "../controllers/customer/get.all.customer.subscriptions.controller.js";
import deleteCustomerSubscriptionController from "../controllers/customer/delete.customer.subscription.controller.js";
import createSubscriptionRequestController from "../controllers/customer/create.subscription.request.controller.js";
import getCustomerSubscriptionRequestsController from "../controllers/customer/get.customer.subscription.requests.controller.js";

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
// ADD CUSTOMER ADDRESS
// ======================================

customerRoutes.post(
    "/addresses",
    customerAuth,
    addCustomerAddressController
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

// ======================================
// REQUEST  SUBSCRIPTION
// ======================================
customerRoutes.post(
    "/subscription-requests",
    customerAuth,
    createSubscriptionRequestController
);
// ======================================
// LIST  SUBSCRIPTION
// ======================================
customerRoutes.get(
    "/subscription-requests",
    customerAuth,
    getCustomerSubscriptionRequestsController
);
// ======================================
// CREATE CUSTOMER SUBSCRIPTION
// ======================================

customerRoutes.post(
    "/subscriptions",
    customerAuth,
    createCustomerSubscriptionController
);

// ======================================
// CREATE CUSTOMER PAYMENT ORDER
// ======================================

customerRoutes.post(
    "/payments/create-order",
    customerAuth,
    createCustomerPaymentController
);

// ======================================
// VERIFY CUSTOMER PAYMENT
// ======================================

customerRoutes.post(
    "/payments/verify",
    customerAuth,
    verifyCustomerPaymentController
);

// Skip customer subscription meals
customerRoutes.post(
    "/subscriptions/:subscriptionId/skips",
    customerAuth,
    skipCustomerSubscriptionController
);


customerRoutes.get(
    "/subscriptions",
    customerAuth,
    getAllCustomerSubscriptionsController
);

customerRoutes.get(
    "/payments/history",
    customerAuth,
    getCustomerPaymentHistoryController
);


// ======================================
// DELETE UNPAID CUSTOMER SUBSCRIPTION
// ======================================

customerRoutes.delete(
    "/subscriptions/:subscriptionId",
    customerAuth,
    deleteCustomerSubscriptionController
);

export default customerRoutes;
