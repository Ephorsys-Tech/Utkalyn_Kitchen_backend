
import mongoose from "mongoose";
import CustomerModel from "../../model/customer.model.js";


const updateAdminCustomerService = async (customerId, updateData) => {
    // ======================================
    // VALIDATE CUSTOMER ID
    // ======================================

    if (!mongoose.Types.ObjectId.isValid(customerId)) {
        const error = new Error("Invalid customer ID.");
        error.statusCode = 400;
        throw error;
    }

    // ======================================
    // FIND CUSTOMER
    // ======================================

    const customer = await CustomerModel.findById(customerId);

    if (!customer) {
        const error = new Error("Customer not found.");
        error.statusCode = 404;
        throw error;
    }

    // ======================================
    // ALLOWED CUSTOMER FIELDS
    // ======================================

    const allowedFields = [
        "fullName",
        "email",
        "phone",
        "altPhone",
    ];

    let updated = false;

    for (const field of allowedFields) {
        if (updateData[field] !== undefined) {
            customer[field] = updateData[field];
            updated = true;
        }
    }

    // ======================================
    // UPDATE REGISTERED ADDRESS
    // ======================================

    if (updateData.address !== undefined) {
        const allowedAddressFields = [
            "houseNo",
            "street",
            "landmark",
            "city",
            "state",
            "pincode",
            "addressType",
            "instructions",
        ];

        if (
            !updateData.address ||
            typeof updateData.address !== "object" ||
            Array.isArray(updateData.address)
        ) {
            const error = new Error("Invalid address data.");
            error.statusCode = 400;
            throw error;
        }

        for (const field of allowedAddressFields) {
            if (updateData.address[field] !== undefined) {
                customer.set(`address.${field}`, updateData.address[field]);
                updated = true;
            }
        }
    }

    if (!updated) {
        const error = new Error("No valid customer fields provided for update.");
        error.statusCode = 400;
        throw error;
    }

    // ======================================
    // SAVE CUSTOMER
    // ======================================

    await customer.save();

    // ======================================
    // SAFE RESPONSE
    // ======================================

    const updatedCustomer = await CustomerModel.findById(customerId)
        .select(
            "-password -passwordResetTokenHash -passwordResetTokenExpire -tokenVersion"
        )
        .lean();

    return {
        customer: updatedCustomer,
    };
};

export default updateAdminCustomerService;
