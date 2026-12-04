
import uploadCustomerProfileImageService from "../../services/customer/upload.customer.profile.image.service.js";

// CUSTOMER PROFILE IMAGE UPLOAD CONTROLLER
const uploadCustomerProfileImageController = async (req, res, next) => {
    try {
        const customerId = req.customer._id;
        const file = req.file;

        console.log("Customer ID:", customerId);
        console.log("Uploaded File:", file?.originalname);

        const customer = await uploadCustomerProfileImageService({
            customerId,
            file,
        });

        return res.status(200).json({
            success: true,
            message: "Profile image updated successfully.",
            customer,
            profileImage: customer.profileImage,
        });
    } catch (error) {
        next(error);
    }
};

export default uploadCustomerProfileImageController;
