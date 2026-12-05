
import getAdminCustomerDetailsService from "../../services/admin/get.admin.customer.details.service.js";

const getAdminCustomerDetailsController = async (req, res, next) => {
    try {
        const result = await getAdminCustomerDetailsService(
            req.params.customerId
        );

        return res.status(200).json({
            success: true,
            message: "Customer details fetched successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export default getAdminCustomerDetailsController;
