
import AdminModel from "../../model/admin.model.js";
import ApiError from "../../utils/ApiError.js";

const logoutAdminService = async ({ adminId }) => {
  const admin = await AdminModel.findById(adminId);

  if (!admin) {
    throw new ApiError(404, "Admin not found.");
  }

  // Invalidate all existing admin tokens
  admin.tokenVersion = (admin.tokenVersion || 0) + 1;

  await admin.save({ validateBeforeSave: false });

  return {
    message: "Admin logged out successfully.",
  };
};

export default logoutAdminService;
