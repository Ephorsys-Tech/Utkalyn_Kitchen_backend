
import jwt from 'jsonwebtoken'
import ApiError from '../utils/ApiError.js'
import CustomerModel from '../model/customer.model.js'

const customerAuth = async (req, res, next) => {
    try {
        let token

        // ======================================
        // GET TOKEN FROM HEADER
        // ======================================

        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith('Bearer ')
        ) {
            token = req.headers.authorization.split(' ')[1]
        }

        if (!token) {
            throw new ApiError(401, 'Access token is required')
        }

        // ======================================
        // VERIFY TOKEN
        // ======================================

        let decoded

        try {
            decoded = jwt.verify(
                token,
                process.env.ACCESS_TOKEN_SECRET
            )
        } catch (verifyError) {
            if (verifyError.name === 'TokenExpiredError') {
                throw new ApiError(401, 'Token expired')
            }

            throw new ApiError(401, 'Invalid token')
        }

        // ======================================
        // FIND CUSTOMER
        // ======================================

        const customer = await CustomerModel.findById(decoded.id)

        if (!customer) {
            throw new ApiError(401, 'Customer not found')
        }

        // ======================================
        // ACCOUNT CHECK
        // ======================================

        if (!customer.isActive) {
            throw new ApiError(403, 'Customer account is inactive')
        }

        if (customer.isBlocked) {
            throw new ApiError(403, 'Customer account is blocked')
        }

        // ======================================
        // PHONE VERIFICATION CHECK
        // ======================================

        if (!customer.isPhoneVerified) {
            throw new ApiError(403, 'Please verify your phone number')
        }

        // ======================================
        // ACCOUNT STATUS CHECK
        // ======================================

        if (customer.accountStatus !== 'active') {
            throw new ApiError(403, 'Customer account is not active')
        }

        // ======================================
        // TOKEN VERSION CHECK
        // ======================================

        if (decoded.tokenVersion !== customer.tokenVersion) {
            throw new ApiError(
                401,
                'Session expired. Please login again.'
            )
        }

        // ======================================
        // ATTACH CUSTOMER TO REQUEST
        // ======================================

        req.customer = customer

        next()
    } catch (error) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            })
        }

        next(error)
    }
}

export default customerAuth
