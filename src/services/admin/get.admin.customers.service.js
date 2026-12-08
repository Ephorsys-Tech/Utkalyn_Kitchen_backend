
import mongoose from "mongoose";
import CustomerModel from "../../model/customer.model.js";


const getAdminCustomersService = async (query = {}) => {
    const {
        search = "",
        status = "all",
        page = 1,
        limit = 10,
    } = query;

    // ======================================
    // VALIDATE PAGINATION
    // ======================================

    const currentPage = Math.max(parseInt(page, 10) || 1, 1);
    const perPage = Math.min(
        Math.max(parseInt(limit, 10) || 10, 1),
        100
    );

    const skip = (currentPage - 1) * perPage;

    // ======================================
    // BUILD SEARCH FILTER
    // ======================================

    const filter = {};

    if (search.trim()) {
        const searchRegex = new RegExp(
            search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            "i"
        );

        filter.$or = [
            { fullName: searchRegex },
            { email: searchRegex },
            { phone: searchRegex },
        ];
    }

    // ======================================
    // ACCOUNT STATUS FILTER
    // ======================================

    switch (status) {
        case "active":
            filter.isActive = true;
            filter.isBlocked = false;
            filter.accountStatus = "active";
            break;

        case "inactive":
            filter.isActive = false;
            filter.isBlocked = false;
            break;

        case "blocked":
            filter.isBlocked = true;
            break;

        case "pending":
            filter.accountStatus = "pending";
            break;

        case "suspended":
            filter.accountStatus = "suspended";
            break;

        case "all":
            break;

        default:
            throw new Error("Invalid customer status filter.");
    }

    // ======================================
    // FETCH CUSTOMERS + COUNTS
    // ======================================

    const [
        customers,
        totalCustomers,
        activeCustomers,
        inactiveCustomers,
        blockedCustomers,
        pendingCustomers,
        suspendedCustomers,
    ] = await Promise.all([
        CustomerModel.find(filter)
            .select(
                "customerId fullName email phone altPhone profileImage isActive isBlocked accountStatus isPhoneVerified isEmailVerified createdAt lastLogin"
            )
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(perPage)
            .lean(),

        CustomerModel.countDocuments(filter),

        CustomerModel.countDocuments({
            isActive: true,
            isBlocked: false,
            accountStatus: "active",
        }),

        CustomerModel.countDocuments({
            isActive: false,
            isBlocked: false,
        }),

        CustomerModel.countDocuments({
            isBlocked: true,
        }),

        CustomerModel.countDocuments({
            accountStatus: "pending",
        }),

        CustomerModel.countDocuments({
            accountStatus: "suspended",
        }),
    ]);

    // ======================================
    // RESPONSE
    // ======================================

    const totalPages = Math.ceil(totalCustomers / perPage);

    return {
        customers,

        statistics: {
            totalCustomers: await CustomerModel.countDocuments(),
            activeCustomers,
            inactiveCustomers,
            blockedCustomers,
            pendingCustomers,
            suspendedCustomers,
        },

        pagination: {
            currentPage,
            limit: perPage,
            totalCustomers,
            totalPages,
            hasNextPage: currentPage < totalPages,
            hasPrevPage: currentPage > 1,
        },
    };
};

export default getAdminCustomersService;
