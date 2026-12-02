
import CustomerModel from "../../model/customer.model.js";
import ApiError from "../../utils/ApiError.js";
import cloudinary from "../../config/cloudinary.js";

import { Readable } from "stream";

// ======================================
// UPLOAD CUSTOMER PROFILE IMAGE SERVICE
// ======================================

const uploadCustomerProfileImageService = async ({
    customerId,
    file,
}) => {

    // ======================================
    // CHECK IMAGE
    // ======================================

    if (!file) {
        throw new ApiError(400, "Please select a profile image.");
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
        throw new ApiError(
            400,
            "Only JPG, PNG and WEBP images are allowed."
        );
    }

    // ======================================
    // FIND CUSTOMER
    // ======================================

    const customer = await CustomerModel.findById(customerId);

    if (!customer) {
        throw new ApiError(404, "Customer not found.");
    }

    // ======================================
    // STORE OLD IMAGE PUBLIC ID
    // ======================================

    const oldPublicId = customer.profileImage?.publicId;

    // ======================================
    // UPLOAD NEW IMAGE TO CLOUDINARY
    // ======================================

    const uploadResult = await new Promise((resolve, reject) => {

        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: "utkalyn-kitchen/customer-profiles",
                resource_type: "image",
                transformation: [
                    {
                        width: 500,
                        height: 500,
                        crop: "fill",
                        gravity: "face",
                    },
                ],
            },

            (error, result) => {

                if (error) {
                    return reject(error);
                }

                resolve(result);
            }
        );

        Readable.from(file.buffer).pipe(uploadStream);

    });

    // ======================================
    // UPDATE CUSTOMER PROFILE IMAGE
    // ======================================

    customer.profileImage = {
        url: uploadResult.secure_url,
        publicId: uploadResult.public_id,
    };

    // ======================================
    // SAVE CUSTOMER
    // ======================================

    try {

        await customer.save();

    } catch (error) {

        // Delete newly uploaded image if DB save fails

        await cloudinary.uploader.destroy(
            uploadResult.public_id
        ).catch(() => { });

        throw error;
    }

    // ======================================
    // DELETE PREVIOUS IMAGE
    // ======================================

    if (
        oldPublicId &&
        oldPublicId !== uploadResult.public_id
    ) {

        try {

            await cloudinary.uploader.destroy(oldPublicId);

        } catch (error) {

            // Old image cleanup failure should not
            // undo the successfully updated profile.

            console.error(
                "Previous profile image deletion failed:",
                error.message
            );

        }
    }

    // ======================================
    // RETURN UPDATED CUSTOMER
    // ======================================

    const updatedCustomer = await CustomerModel.findById(customerId)
        .select(
            "fullName email phone altPhone profileImage address isPhoneVerified isEmailVerified accountStatus createdAt currentSubscription"
        );

    return updatedCustomer;
};

export default uploadCustomerProfileImageService;
