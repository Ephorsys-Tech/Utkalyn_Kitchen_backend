
import loginAdminService from "../../services/auth/login.admin.service.js";

const loginAdminController = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { admin, authToken } = await loginAdminService({
      email,
      password,
      req,
    });

    res.cookie("adminAuthToken", authToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        lastLogin: admin.lastLogin,
      },
    });
  } catch (error) {
    next(error);
  }
};

export default loginAdminController;
