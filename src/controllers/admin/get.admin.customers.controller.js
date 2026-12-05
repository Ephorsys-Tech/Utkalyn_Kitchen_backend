
import getAdminCustomersService from "../../services/admin/get.admin.customers.service.js";

const getAdminCustomersController = async (req, res, next) => {
    try {
        const result = await getAdminCustomersService(req.query);

        return res.status(200).json({
            success: true,
            message: "Customers fetched successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export default getAdminCustomersController;
