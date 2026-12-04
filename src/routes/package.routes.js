
import express from "express";

import {
    createPackageController,
    getAllPackagesController,
    getSinglePackageController,
    updatePackageController,
    deletePackageController,
} from "../controllers/package/package.controller.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";



const packageRoutes = express.Router();

// Public APIs
packageRoutes.get("/", getAllPackagesController);
packageRoutes.get("/:slug", getSinglePackageController);

// Admin protected APIs
packageRoutes.post("/", isAuthenticated, createPackageController);
packageRoutes.patch("/:slug", isAuthenticated, updatePackageController);
packageRoutes.delete("/:slug", isAuthenticated, deletePackageController);

export default packageRoutes;
