
import 'dotenv/config'
import { v2 as cloudinary } from 'cloudinary'

const cloudName = process.env.CLOUDINARY_NAME
const apiKey = process.env.CLOUDINARY_API_KEY
const apiSecret = process.env.CLOUDINARY_SECRET_KEY

if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
        'Cloudinary configuration missing. Check CLOUDINARY_NAME, CLOUDINARY_API_KEY and CLOUDINARY_SECRET_KEY in your backend .env file.'
    )
}

cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true
})

export default cloudinary
