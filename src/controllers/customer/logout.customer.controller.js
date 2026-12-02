
import logoutCustomerService from "../../services/customer/logout.customer.service.js";

const logoutCustomerController = async (req, res, next) => {
    try {
        const result = await logoutCustomerService({
            customerId: req.customer._id,
        });

        // Clear customer authentication cookie
        res.clearCookie("customerAuthToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: "/",
        });

        return res.status(200).json({
            success: true,
            message: result.message,
        });

    } catch (error) {
        next(error);
    }
};

export default logoutCustomerController;
