
import mongoose from "mongoose";

import SubscriptionLead from "../../model/subscription.lead.model.js";
import ApiError from "../../utils/ApiError.js";

// ======================================
// HELPER: VALIDATE REQUEST ID
// ======================================

const validateRequestId = (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new ApiError(400, "Invalid subscription request ID.");
    }
};

// ======================================
// HELPER: GET REQUEST
// ======================================

const getRequest = async (id) => {
    validateRequestId(id);

    const request = await SubscriptionLead.findById(id);

    if (!request) {
        throw new ApiError(404, "Subscription request not found.");
    }

    return request;
};

// ======================================
// HELPER: POPULATE REQUEST
// ======================================

const populateRequest = (query) => {
    return query
        .populate("customer", "customerId name email phone")
        .populate(
            "package",
            "name slug image price foodPreference mealPreference durationDays"
        )
        .populate(
            "paymentId",
            "amount currency status receiptNumber createdAt"
        )
        .populate("subscriptionId")
        .lean();
};

// ======================================
// MAIN ADMIN SUBSCRIPTION REQUEST SERVICE
// ======================================

const adminSubscriptionRequestService = async (
    action,
    {
        id,
        query = {},
        body = {},
        adminId = null,
    } = {}
) => {

    // ======================================
    // 1. GET ALL SUBSCRIPTION REQUESTS
    // ======================================

    if (action === "list") {
        const {
            status,
            deliveryFeasibility,
            search,
            page = 1,
            limit = 10,
        } = query;

        const currentPage = Math.max(1, Number(page) || 1);

        const perPage = Math.min(
            100,
            Math.max(1, Number(limit) || 10)
        );

        const filter = {};

        if (status && status !== "all") {
            filter.status = status;
        }

        if (
            deliveryFeasibility &&
            deliveryFeasibility !== "all"
        ) {
            filter.deliveryFeasibility = deliveryFeasibility;
        }

        if (search?.trim()) {
            const searchRegex = new RegExp(
                search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                "i"
            );

            filter.$or = [
                {
                    "requestedDeliveryDetails.fullName": searchRegex,
                },
                {
                    "requestedDeliveryDetails.phone": searchRegex,
                },
                {
                    "requestedDeliveryDetails.email": searchRegex,
                },
                {
                    "requestedDeliveryDetails.city": searchRegex,
                },
                {
                    "requestedDeliveryDetails.pincode": searchRegex,
                },
                {
                    "packageSnapshot.name": searchRegex,
                },
            ];
        }

        const [requests, totalRequests] = await Promise.all([
            populateRequest(
                SubscriptionLead.find(filter)
                    .sort({ createdAt: -1 })
                    .skip((currentPage - 1) * perPage)
                    .limit(perPage)
            ),

            SubscriptionLead.countDocuments(filter),
        ]);

        // Status-wise counts
        const statusCounts = await SubscriptionLead.aggregate([
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 },
                },
            },
        ]);

        const counts = {};

        statusCounts.forEach((item) => {
            counts[item._id] = item.count;
        });

        return {
            requests,
            totalRequests,
            currentPage,
            totalPages: Math.ceil(totalRequests / perPage),
            limit: perPage,
            statusCounts: counts,
        };
    }

    // ======================================
    // 2. GET SINGLE REQUEST DETAILS
    // ======================================

    if (action === "details") {
        validateRequestId(id);

        const request = await populateRequest(
            SubscriptionLead.findById(id)
        );

        if (!request) {
            throw new ApiError(404, "Subscription request not found.");
        }

        return request;
    }

    // All remaining actions require a valid request
    const request = await getRequest(id);

    // ======================================
    // 3. MARK CUSTOMER CONTACTED
    // ======================================

    if (action === "contact") {
        if (
            [
                "rejected",
                "payment_completed",
                "converted",
            ].includes(request.status)
        ) {
            throw new ApiError(
                400,
                "This request cannot be marked as contacted."
            );
        }

        request.status = "contact_pending";
        request.contactedAt = new Date();

        if (adminId && mongoose.Types.ObjectId.isValid(adminId)) {
            request.assignedAdmin = adminId;
        }

        if (body.adminRemarks !== undefined) {
            request.adminRemarks = body.adminRemarks;
        }

        await request.save();

        return {
            message: "Customer marked as contacted successfully.",
            data: request,
        };
    }

    // ======================================
    // 4. VERIFY / UPDATE CUSTOMER DETAILS
    // ======================================

    if (action === "verify") {
        if (
            [
                "rejected",
                "payment_completed",
                "converted",
            ].includes(request.status)
        ) {
            throw new ApiError(
                400,
                "This request cannot be edited."
            );
        }

        const {
            verifiedDeliveryDetails,
            verifiedPackage,
            adminRemarks,
        } = body;

        // Update verified delivery information
        if (verifiedDeliveryDetails) {
            const allowedDeliveryFields = [
                "fullName",
                "phone",
                "email",
                "houseNo",
                "street",
                "landmark",
                "addressType",
                "city",
                "state",
                "pincode",
                "instructions",
            ];

            const updatedDetails = {
                ...(request.verifiedDeliveryDetails?.toObject?.() ||
                    request.verifiedDeliveryDetails ||
                    {}),
            };

            for (const field of allowedDeliveryFields) {
                if (
                    Object.prototype.hasOwnProperty.call(
                        verifiedDeliveryDetails,
                        field
                    )
                ) {
                    updatedDetails[field] =
                        verifiedDeliveryDetails[field];
                }
            }

            request.verifiedDeliveryDetails = updatedDetails;
        }

        // Update verified package information
        if (verifiedPackage) {
            const allowedPackageFields = [
                "packageId",
                "packageName",
                "price",
                "durationDays",
            ];

            const updatedPackage = {
                ...(request.verifiedPackage?.toObject?.() ||
                    request.verifiedPackage ||
                    {}),
            };

            for (const field of allowedPackageFields) {
                if (
                    Object.prototype.hasOwnProperty.call(
                        verifiedPackage,
                        field
                    )
                ) {
                    updatedPackage[field] = verifiedPackage[field];
                }
            }

            request.verifiedPackage = updatedPackage;
        }

        if (adminRemarks !== undefined) {
            request.adminRemarks = adminRemarks;
        }

        request.status = "details_updated";

        if (adminId && mongoose.Types.ObjectId.isValid(adminId)) {
            request.assignedAdmin = adminId;
        }

        await request.save();

        return {
            message: "Subscription request details updated successfully.",
            data: request,
        };
    }

    // ======================================
    // 5. UPDATE DELIVERY FEASIBILITY
    // ======================================

    if (action === "delivery") {
        const { deliveryFeasibility, adminRemarks } = body;

        const allowedValues = [
            "pending",
            "possible",
            "not_possible",
        ];

        if (!allowedValues.includes(deliveryFeasibility)) {
            throw new ApiError(
                400,
                "Invalid delivery feasibility value."
            );
        }

        if (
            [
                "rejected",
                "payment_completed",
                "converted",
            ].includes(request.status)
        ) {
            throw new ApiError(
                400,
                "Delivery feasibility cannot be changed for this request."
            );
        }

        request.deliveryFeasibility = deliveryFeasibility;

        if (adminRemarks !== undefined) {
            request.adminRemarks = adminRemarks;
        }

        if (
            deliveryFeasibility === "pending" ||
            deliveryFeasibility === "not_possible"
        ) {
            request.status = "delivery_feasibility_pending";
        }

        if (adminId && mongoose.Types.ObjectId.isValid(adminId)) {
            request.assignedAdmin = adminId;
        }

        await request.save();

        return {
            message: "Delivery feasibility updated successfully.",
            data: request,
        };
    }

    // ======================================
    // 6. APPROVE SUBSCRIPTION REQUEST
    // ======================================

    if (action === "approve") {
        if (request.status === "rejected") {
            throw new ApiError(
                400,
                "Rejected requests cannot be approved."
            );
        }

        if (
            request.status === "payment_completed" ||
            request.status === "converted"
        ) {
            throw new ApiError(
                400,
                "This request has already been converted."
            );
        }

        if (request.deliveryFeasibility !== "possible") {
            throw new ApiError(
                400,
                "Please confirm delivery feasibility before approving."
            );
        }

        if (
            request.status === "payment_requested" ||
            request.status === "payment_completed" ||
            request.status === "converted"
        ) {
            throw new ApiError(
                400,
                "This request has already moved to payment or activation."
            );
        }

        const { adminRemarks } = body;

        // Ensure verified details and package exist
        if (!request.verifiedDeliveryDetails?.fullName) {
            throw new ApiError(
                400,
                "Please verify customer delivery details before approval."
            );
        }

        if (
            !request.verifiedPackage?.packageId ||
            !request.verifiedPackage?.packageName ||
            typeof request.verifiedPackage?.price !== "number" ||
            request.verifiedPackage.price <= 0 ||
            typeof request.verifiedPackage?.durationDays !== "number" ||
            request.verifiedPackage.durationDays <= 0
        ) {
            throw new ApiError(
                400,
                "Please verify package name, price and duration before approval."
            );
        }

        request.status = "approved";
        request.approvedAt = new Date();

        if (adminRemarks !== undefined) {
            request.adminRemarks = adminRemarks;
        }

        if (adminId && mongoose.Types.ObjectId.isValid(adminId)) {
            request.assignedAdmin = adminId;
        }

        await request.save();

        return {
            message: "Subscription request approved successfully.",
            data: request,
        };
    }

    // ======================================
    // 7. SUGGEST ALTERNATIVE PACKAGE/LOCATION
    // ======================================

    if (action === "alternative") {
        if (
            [
                "rejected",
                "payment_completed",
                "converted",
            ].includes(request.status)
        ) {
            throw new ApiError(
                400,
                "Alternative cannot be suggested for this request."
            );
        }

        const {
            packageId,
            packageName,
            suggestedLocation,
            remarks,
            adminRemarks,
        } = body;

        if (
            !packageName &&
            !suggestedLocation &&
            !remarks
        ) {
            throw new ApiError(
                400,
                "Please provide an alternative package, location or remarks."
            );
        }

        if (
            packageId &&
            !mongoose.Types.ObjectId.isValid(packageId)
        ) {
            throw new ApiError(
                400,
                "Invalid alternative package ID."
            );
        }

        request.alternativeSuggestion = {
            packageId: packageId || null,
            packageName: packageName || "",
            suggestedLocation: suggestedLocation || "",
            remarks: remarks || "",
        };

        request.status = "alternative_suggested";

        if (adminRemarks !== undefined) {
            request.adminRemarks = adminRemarks;
        }

        if (adminId && mongoose.Types.ObjectId.isValid(adminId)) {
            request.assignedAdmin = adminId;
        }

        await request.save();

        return {
            message: "Alternative suggestion saved successfully.",
            data: request,
        };
    }

    // ======================================
    // 8. REJECT SUBSCRIPTION REQUEST
    // ======================================

    if (action === "reject") {
        if (
            [
                "payment_completed",
                "converted",
            ].includes(request.status)
        ) {
            throw new ApiError(
                400,
                "A paid or converted request cannot be rejected."
            );
        }

        if (request.status === "rejected") {
            throw new ApiError(
                400,
                "This request is already rejected."
            );
        }

        const { rejectionReason, adminRemarks } = body;

        if (!rejectionReason?.trim()) {
            throw new ApiError(
                400,
                "Please provide a rejection reason."
            );
        }

        request.rejectionReason = rejectionReason.trim();

        if (adminRemarks !== undefined) {
            request.adminRemarks = adminRemarks;
        }

        request.status = "rejected";

        if (adminId && mongoose.Types.ObjectId.isValid(adminId)) {
            request.assignedAdmin = adminId;
        }

        await request.save();

        return {
            message: "Subscription request rejected successfully.",
            data: request,
        };
    }

    // ======================================
    // 9. SEND PAYMENT REQUEST
    // ======================================

    if (action === "payment-request") {
        if (request.status !== "approved") {
            throw new ApiError(
                400,
                "Only approved requests can receive a payment request."
            );
        }

        if (request.deliveryFeasibility !== "possible") {
            throw new ApiError(
                400,
                "Delivery must be confirmed before requesting payment."
            );
        }

        const paymentAmount =
            request.verifiedPackage?.price ??
            request.packageSnapshot?.price;

        if (
            typeof paymentAmount !== "number" ||
            !Number.isFinite(paymentAmount) ||
            paymentAmount <= 0
        ) {
            throw new ApiError(
                400,
                "A valid package price is required before requesting payment."
            );
        }

        request.status = "payment_requested";
        request.paymentRequestedAt = new Date();

        if (body.adminRemarks !== undefined) {
            request.adminRemarks = body.adminRemarks;
        }

        if (adminId && mongoose.Types.ObjectId.isValid(adminId)) {
            request.assignedAdmin = adminId;
        }

        await request.save();

        return {
            message: "Payment request status updated successfully.",
            data: request,
        };
    }

    // ======================================
    // INVALID ACTION
    // ======================================

    throw new ApiError(400, "Invalid subscription request action.");
};

export default adminSubscriptionRequestService;
