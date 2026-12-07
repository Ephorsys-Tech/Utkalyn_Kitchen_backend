import Package from "../../model/package.model.js";


const createPackageService = async (payload) => {
    const existingPackage = await Package.findOne({
        slug: payload.slug,
    });

    if (existingPackage) {
        throw new Error("Package with this slug already exists");
    }

    return await Package.create(payload);
};


const getAllPackagesService = async (filters = {}) => {
    const query = {};

    if (filters.planType) {
        query.planType = filters.planType;
    }

    if (filters.foodPreference) {
        query.foodPreference = filters.foodPreference;
    }

    if (filters.mealPreference) {
        query.mealPreference = filters.mealPreference;
    }

    if (filters.isActive !== undefined) {
        query.isActive = filters.isActive === "true";
    }

    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(filters.limit) || 10));
    const skip = (page - 1) * limit;

    const [packages, total] = await Promise.all([
        Package.find(query)
            .sort({ sortOrder: 1, createdAt: -1 })
            .skip(skip)
            .limit(limit),

        Package.countDocuments(query),
    ]);

    return {
        packages,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        },
    };
};


const getSinglePackageService = async (slug) => {
    const packageData = await Package.findOne({ slug });

    if (!packageData) {
        throw new Error("Package not found");
    }

    return packageData;
};


const updatePackageService = async (slug, payload) => {
    const packageData = await Package.findOne({ slug });

    if (!packageData) {
        throw new Error("Package not found");
    }

    // Allowed fields for package update.
    const allowedFields = [
        "name",
        "foodPreference",
        "mealPreference",
        "description",
        "price",
        "image",
        "features",
        "isActive",
        "sortOrder",
    ];

    allowedFields.forEach((field) => {
        if (payload[field] !== undefined) {
            packageData[field] = payload[field];
        }
    });

    await packageData.save();

    return packageData;
};


const deletePackageService = async (slug) => {
    const packageData = await Package.findOne({ slug });

    if (!packageData) {
        throw new Error("Package not found");
    }

    // Soft deactivate package.
    packageData.isActive = false;

    await packageData.save();

    return packageData;
};


export {
    createPackageService,
    getAllPackagesService,
    getSinglePackageService,
    updatePackageService,
    deletePackageService,
};