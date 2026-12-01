
import loginCustomerService from "../../services/customer/login.customer.service.js";

// ======================================
// CUSTOMER LOGIN CONTROLLER
// ======================================

const loginCustomerController = async (req, res, next) => {

    try {

        // ======================================
        // GET LOGIN DETAILS
        // ======================================

        const { identifier, password } = req.body;

        // ======================================
        // CALL LOGIN SERVICE
        // ======================================

        const { customer, accessToken, refreshToken } =
            await loginCustomerService({
                identifier,
                password,
                req,
            });

        // ======================================
        // SET REFRESH TOKEN COOKIE
        // ======================================

        res.cookie("customerRefreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        // ======================================
        // RESPONSE
        // ======================================

        return res.status(200).json({
            success: true,
            message: "Customer Login Successfully.",

            accessToken,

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
