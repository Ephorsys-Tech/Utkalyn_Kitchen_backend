
import {
    createPackageService,
    getAllPackagesService,
    getSinglePackageService,
    updatePackageService,
    deletePackageService,
} from "../../services/package/package.service.js";

const createPackageController = async (req, res) => {
    try {
        const { name, planType, mealPreference, price } = req.body;

        if (!name || !planType || !mealPreference || price === undefined) {
            return res.status(400).json({
                success: false,
                message: "Name, plan type, meal preference and price are required",
            });
        }

        if (!["trial", "weekly", "monthly"].includes(planType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan type",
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

        const slug = `${planType}-${mealPreference}`;

        const packageData = await createPackageService({
            ...req.body,
            name: name.trim(),
            slug,
            price: Number(price),
        });

        return res.status(201).json({
            success: true,
            message: "Package created successfully",
            data: packageData,
        });
    } catch (error) {
        return res.status(error.message.includes("already exists") ? 409 : 400).json({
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
