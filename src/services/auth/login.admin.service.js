
import AdminModel from "../../model/admin.model.js";
import ApiError from "../../utils/ApiError.js";
import generateAccessToken from "../../utils/generateAccessToken.js";

const loginAdminService = async ({ email, password, req }) => {
  if (!email || !password) {
    throw new ApiError(400, "Email and password are required.");
  }

  const admin = await AdminModel.findOne({
    email: email.trim().toLowerCase(),
  }).select("+password");

  if (!admin) {
    throw new ApiError(401, "Invalid email or password.");
  }

  if (!admin.isActive) {
    throw new ApiError(403, "Account is inactive.");
  }

  if (admin.isBlocked) {
    throw new ApiError(403, "Account is blocked.");
  }

  const isPasswordCorrect = await admin.comparePassword(password);

  if (!isPasswordCorrect) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const authToken = generateAccessToken(admin);

  admin.lastLogin = new Date();
  admin.lastLoginIP = req.ip;

  await admin.save();

  return {
    admin,
    authToken,
  };
};

export default loginAdminService;
