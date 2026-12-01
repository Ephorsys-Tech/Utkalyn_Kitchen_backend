
import CustomerModel from '../../model/customer.model.js'
import ApiError from '../../utils/ApiError.js'

const logoutCustomerService = async ({ customerId }) => {
    const customer = await CustomerModel.findById(customerId)
        .select('+refreshToken')

    if (!customer) {
        throw new ApiError(404, 'Customer not found.')
    }

    // Invalidate refresh token
    customer.refreshToken = null

    await customer.save({ validateBeforeSave: false })

    return {
        message: 'Customer logged out successfully.'
    }
}

export default logoutCustomerService
