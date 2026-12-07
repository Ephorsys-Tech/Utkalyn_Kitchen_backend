import {
    createPackageService,
    getAllPackagesService,
    getSinglePackageService,
    updatePackageService,
    deletePackageService,
} from "../../services/package/package.service.js";

const createPackageController = async (req, res) => {
    try {
        const {
            name,
            planType,
            foodPreference,
            mealPreference,
            price,
        } = req.body;

        if (
            !name ||
            !planType ||
            !foodPreference ||
            !mealPreference ||
            price === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, plan type, food preference, meal preference and price are required",
            });
        }

        if (!["trial", "weekly", "monthly"].includes(planType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan type",
            });
        }

        if (!["veg", "nonVeg"].includes(foodPreference)) {
            return res.status(400).json({
                success: false,
                message: "Invalid food preference. Select veg or nonVeg",
            });
        }

        if (!["both", "lunch", "dinner"].includes(mealPreference)) {
            return res.status(400).json({
                success: false,
                message: "Invalid meal preference",
            });
        }

        if (!Number.isFinite(Number(price)) || Number(price) < 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid package price",
            });
        }

        // Include foodPreference to avoid Veg/Non-Veg slug conflicts.
        const slug = `${planType}-${mealPreference}-${foodPreference}`;

        const packageData = await createPackageService({
            ...req.body,
            name: name.trim(),
            slug,
            planType,
            foodPreference,
            mealPreference,
            price: Number(price),
        });

        return res.status(201).json({
            success: true,
            message: "Package created successfully",
            data: packageData,
        });

    } catch (error) {
        const statusCode = error.message.includes("already exists")
            ? 409
            : 400;

        return res.status(statusCode).json({
            success: false,
            message: error.message,
        });
    }
};


const getAllPackagesController = async (req, res) => {
    try {
        const result = await getAllPackagesService(req.query);

        return res.status(200).json({
            success: true,
            message: "Packages fetched successfully",
            data: result.packages,
            pagination: result.pagination,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


const getSinglePackageController = async (req, res) => {
    try {
        const packageData = await getSinglePackageService(req.params.slug);

        return res.status(200).json({
            success: true,
            message: "Package fetched successfully",
            data: packageData,
        });

    } catch (error) {
        return res.status(404).json({
            success: false,
            message: error.message,
        });
    }
};


const updatePackageController = async (req, res) => {
    try {
        const { foodPreference, mealPreference, price } = req.body;

        // Validate food preference only when supplied.
        if (
            foodPreference !== undefined &&
            !["veg", "nonVeg"].includes(foodPreference)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid food preference. Select veg or nonVeg",
            });
        }

        // Validate meal preference only when supplied.
        if (
            mealPreference !== undefined &&
            !["both", "lunch", "dinner"].includes(mealPreference)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid meal preference",
            });
        }

        if (
            price !== undefined &&
            (!Number.isFinite(Number(price)) || Number(price) < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid package price",
            });
        }

        const packageData = await updatePackageService(
            req.params.slug,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: "Package updated successfully",
            data: packageData,
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};


const deletePackageController = async (req, res) => {
    try {
        await deletePackageService(req.params.slug);

        return res.status(200).json({
            success: true,
            message: "Package deactivated successfully",
        });

    } catch (error) {
        return res.status(404).json({
            success: false,
            message: error.message,
        });
    }
};


export {
    createPackageController,
    getAllPackagesController,
    getSinglePackageController,
    updatePackageController,
    deletePackageController,
};