
import updateAdminCustomerService from "../../services/admin/update.admin.customer.service.js";

const updateAdminCustomerController = async (req, res, next) => {
    try {
        const { customerId } = req.params;
        const updateData = req.body;

        const result = await updateAdminCustomerService(
            customerId,
            updateData
        );

        return res.status(200).json({
            success: true,
            message: "Customer details updated successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export default updateAdminCustomerController;
