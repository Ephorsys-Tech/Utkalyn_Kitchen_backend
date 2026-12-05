import getAdminDashboardService from "../../services/admin/get.admin.dashboard.service.js";

const getAdminDashboardController = async (req, res, next) => {
    try {
        const { range = "30d" } = req.query;

        const allowedRanges = ["7d", "30d", "90d", "1y"];

        if (!allowedRanges.includes(range)) {
            return res.status(400).json({
                success: false,
                message: "Invalid date range. Use 7d, 30d, 90d or 1y."
            });
        }

        const result = await getAdminDashboardService(range);

        return res.status(200).json({
            success: true,
            message: "Dashboard data fetched successfully.",
            data: result
        });

    } catch (error) {
        next(error);
    }
};

export default getAdminDashboardController;