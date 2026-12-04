import loginCustomerService from "../../services/customer/login.customer.service.js";

const loginCustomerController = async (req, res, next) => {
    try {
        const { identifier, password } = req.body;

        const { customer, authToken } =
            await loginCustomerService({
                identifier,
                password,
                req,
            });

        res.cookie("customerAuthToken", authToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
            path: "/",
        });

        return res.status(200).json({
            success: true,
            message: "Customer Login Successfully.",
            customer: {
                id: customer._id,
                fullName: customer.fullName,
                email: customer.email,
                phone: customer.phone,
                profileImage: customer.profileImage,
                accountStatus: customer.accountStatus,
                isPhoneVerified: customer.isPhoneVerified,
            },
        });
    } catch (error) {
        next(error);
    }
};

export default loginCustomerController;