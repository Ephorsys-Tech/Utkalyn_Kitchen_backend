
import getAdminTodayMealsService from "../../services/admin/get.admin.today.meals.service.js";

const getAdminTodayMealsController = async (req, res, next) => {
    try {
        const result = await getAdminTodayMealsService();

        return res.status(200).json({
            success: true,
            message: "Today's meals fetched successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export default getAdminTodayMealsController;
