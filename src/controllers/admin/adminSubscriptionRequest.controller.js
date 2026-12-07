
import adminSubscriptionRequestService from "../../services/admin/adminSubscriptionRequest.service.js";
import ApiError from "../../utils/ApiError.js";

// ======================================
// ADMIN SUBSCRIPTION REQUEST CONTROLLER
// ======================================

const adminSubscriptionRequestController = async (req, res, next) => {
    try {
        const { id, action } = req.params;

        const adminId =
            req.admin?._id ||
            req.user?._id ||
            null;

        let result;

        // ======================================
        // 1. GET ALL SUBSCRIPTION REQUESTS
        // GET /admin/subscription-requests
        // ======================================

        if (req.method === "GET" && !id) {
            result = await adminSubscriptionRequestService("list", {
                query: req.query,
            });

            return res.status(200).json({
                success: true,
                message: "Subscription requests fetched successfully.",
                data: result,
            });
        }

        // ======================================
        // 2. GET SINGLE SUBSCRIPTION REQUEST
        // GET /admin/subscription-requests/:id
        // ======================================

        if (req.method === "GET" && id) {
            result = await adminSubscriptionRequestService("details", {
                id,
            });

            return res.status(200).json({
                success: true,
                message: "Subscription request details fetched successfully.",
                data: result,
            });
        }

        // ======================================
        // 3. UPDATE SUBSCRIPTION REQUEST
        // PATCH /admin/subscription-requests/:id/:action
        // ======================================

        if (req.method === "PATCH" && id && action) {
            const allowedActions = [
                "contact",
                "verify",
                "delivery",
                "approve",
                "alternative",
                "reject",
                "payment-request",
            ];

            if (!allowedActions.includes(action)) {
                throw new ApiError(400, "Invalid subscription request action.");
            }

            result = await adminSubscriptionRequestService(action, {
                id,
                body: req.body,
                adminId,
            });

            return res.status(200).json({
                success: true,
                message: result.message,
                data: result.data,
            });
        }

        throw new ApiError(404, "Subscription request endpoint not found.");

    } catch (error) {
        next(error);
    }
};

export default adminSubscriptionRequestController;
