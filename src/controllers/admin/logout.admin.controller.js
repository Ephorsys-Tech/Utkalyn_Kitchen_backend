
import logoutAdminService from "../../services/auth/logout.admin.service.js";

const logoutAdminController = async (req, res, next) => {
  try {
    const result = await logoutAdminService({
      adminId: req.admin._id,
    });

    // Clear admin authentication cookie
    res.clearCookie("adminAuthToken", {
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

export default logoutAdminController;
