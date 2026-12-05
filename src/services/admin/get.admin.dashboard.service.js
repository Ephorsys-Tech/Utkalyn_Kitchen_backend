import CustomerModel from "../../model/customer.model.js";
import Payment from "../../model/payment.model.js";
import Subscription from "../../model/subscription.model.js";

// ======================================
// DATE RANGE HELPER
// ======================================

const getDateRange = (range = "30d") => {
    const endDate = new Date();
    const startDate = new Date(endDate);

    switch (range) {
        case "7d":
            startDate.setDate(startDate.getDate() - 6);
            break;

        case "90d":
            startDate.setDate(startDate.getDate() - 89);
            break;

        case "1y":
            startDate.setFullYear(startDate.getFullYear() - 1);
            break;

        case "30d":
        default:
            range = "30d";
            startDate.setDate(startDate.getDate() - 29);
            break;
    }

    startDate.setHours(0, 0, 0, 0);

    return {
        range,
        startDate,
        endDate,
        previousStartDate: new Date(
            startDate.getTime() - (endDate.getTime() - startDate.getTime())
        ),
        previousEndDate: new Date(startDate.getTime() - 1)
    };
};

// ======================================
// REVENUE HELPER
// Net revenue excludes full refunds and
// deducts partial refund amounts.
// ======================================

const getRevenue = async (startDate, endDate) => {
    const result = await Payment.aggregate([
        {
            $match: {
                status: { $in: ["paid", "partially_refunded"] },
                paidAt: {
                    $gte: startDate,
                    $lte: endDate
                }
            }
        },
        {
            $group: {
                _id: null,
                total: {
                    $sum: {
                        $cond: [
                            { $eq: ["$status", "partially_refunded"] },
                            {
                                $subtract: [
                                    "$amount",
                                    { $ifNull: ["$refund.amount", 0] }
                                ]
                            },
                            "$amount"
                        ]
                    }
                }
            }
        }
    ]);

    return result[0]?.total || 0;
};

// ======================================
// PERCENTAGE GROWTH HELPER
// ======================================

const getGrowth = (current, previous) => {
    if (previous === 0) {
        return current > 0 ? 100 : 0;
    }

    return Number(
        (((current - previous) / previous) * 100).toFixed(1)
    );
};

// ======================================
// REVENUE OVERVIEW
// Daily for 7d / 30d / 90d
// Monthly for 1y
// ======================================

const getRevenueOverview = async (startDate, endDate, range) => {
    const groupByMonth = range === "1y";

    const dateFormat = groupByMonth
        ? "%Y-%m"
        : "%Y-%m-%d";

    const results = await Payment.aggregate([
        {
            $match: {
                status: { $in: ["paid", "partially_refunded"] },
                paidAt: {
                    $gte: startDate,
                    $lte: endDate
                }
            }
        },
        {
            $group: {
                _id: {
                    $dateToString: {
                        format: dateFormat,
                        date: "$paidAt"
                    }
                },
                revenue: {
                    $sum: {
                        $cond: [
                            { $eq: ["$status", "partially_refunded"] },
                            {
                                $subtract: [
                                    "$amount",
                                    { $ifNull: ["$refund.amount", 0] }
                                ]
                            },
                            "$amount"
                        ]
                    }
                }
            }
        },
        { $sort: { _id: 1 } },
        {
            $project: {
                _id: 0,
                date: "$_id",
                revenue: 1
            }
        }
    ]);

    return results;
};

// ======================================
// SUBSCRIPTION STATUS
// ======================================

const getSubscriptionStatus = async () => {
    const results = await Subscription.aggregate([
        {
            $group: {
                _id: "$status",
                count: { $sum: 1 }
            }
        }
    ]);

    const status = {
        active: 0,
        paused: 0,
        completed: 0,
        cancelled: 0,
        pending: 0,
        expired: 0
    };

    results.forEach((item) => {
        if (Object.prototype.hasOwnProperty.call(status, item._id)) {
            status[item._id] = item.count;
        }
    });

    return status;
};

// ======================================
// MAIN DASHBOARD SERVICE
// ======================================

const getAdminDashboardService = async (requestedRange = "30d") => {
    const {
        range,
        startDate,
        endDate,
        previousStartDate,
        previousEndDate
    } = getDateRange(requestedRange);

    const [
        totalCustomers,
        activeSubscriptions,
        totalRevenue,
        previousRevenue,
        currentPeriodCustomers,
        previousPeriodCustomers,
        currentPeriodSubscriptions,
        previousPeriodSubscriptions,
        revenueOverview,
        subscriptionStatus,
        recentPayments,
        recentSubscriptions
    ] = await Promise.all([

        // Total registered customers
        CustomerModel.countDocuments(),

        // Currently active subscriptions
        Subscription.countDocuments({
            status: "active"
        }),

        // Revenue in selected period
        getRevenue(startDate, endDate),

        // Revenue in previous comparable period
        getRevenue(previousStartDate, previousEndDate),

        // Customers registered in selected period
        CustomerModel.countDocuments({
            createdAt: {
                $gte: startDate,
                $lte: endDate
            }
        }),

        // Customers registered in previous period
        CustomerModel.countDocuments({
            createdAt: {
                $gte: previousStartDate,
                $lte: previousEndDate
            }
        }),

        // Subscriptions activated in selected period
        Subscription.countDocuments({
            status: "active",
            activatedAt: {
                $gte: startDate,
                $lte: endDate
            }
        }),

        // Subscriptions activated in previous period
        Subscription.countDocuments({
            status: "active",
            activatedAt: {
                $gte: previousStartDate,
                $lte: previousEndDate
            }
        }),

        // Revenue chart
        getRevenueOverview(startDate, endDate, range),

        // Subscription status chart
        getSubscriptionStatus(),

        // Latest 5 payments
        Payment.find()
            .select("-paymentSignature -__v")
            .populate("customerId", "fullName email phone")
            .sort({ createdAt: -1 })
            .limit(5)
            .lean(),

        // Latest 5 subscriptions
        Subscription.find()
            .select("-__v")
            .populate("customerId", "fullName email phone")
            .sort({ createdAt: -1 })
            .limit(5)
            .lean()
    ]);

    return {
        filters: {
            range,
            startDate,
            endDate
        },

        overview: {
            totalCustomers,
            activeSubscriptions,
            totalRevenue,

            growth: {
                customers: getGrowth(
                    currentPeriodCustomers,
                    previousPeriodCustomers
                ),

                subscriptions: getGrowth(
                    currentPeriodSubscriptions,
                    previousPeriodSubscriptions
                ),

                revenue: getGrowth(
                    totalRevenue,
                    previousRevenue
                )
            }
        },

        revenueOverview,

        subscriptionStatus,

        recentPayments,

        recentSubscriptions
    };
};

export default getAdminDashboardService;