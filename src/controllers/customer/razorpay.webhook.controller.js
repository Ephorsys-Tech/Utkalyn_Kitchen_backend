
import crypto from "crypto";
import processRazorpayWebhookService from "../../services/customer/razorpay.webhook.service.js";

const razorpayWebhookController = async (req, res) => {
    try {
        const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
        const receivedSignature = req.headers["x-razorpay-signature"];

        if (!webhookSecret) {
            console.error("RAZORPAY_WEBHOOK_SECRET is missing.");
            return res.status(500).json({
                success: false,
                message: "Webhook configuration error.",
            });
        }

        if (!Buffer.isBuffer(req.body) || !receivedSignature) {
            return res.status(400).json({
                success: false,
                message: "Invalid webhook request.",
            });
        }

        const expectedSignature = crypto
            .createHmac("sha256", webhookSecret)
            .update(req.body)
            .digest("hex");

        const received = Buffer.from(receivedSignature, "hex");
        const expected = Buffer.from(expectedSignature, "hex");

        if (
            received.length !== expected.length ||
            !crypto.timingSafeEqual(received, expected)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid webhook signature.",
            });
        }

        // Parse JSON only after signature verification.
        const event = JSON.parse(req.body.toString("utf8"));

        const result = await processRazorpayWebhookService(event);

        return res.status(200).json({
            success: true,
            message: result.message,
        });
    } catch (error) {
        console.error("Razorpay webhook error:", error);

        return res.status(500).json({
            success: false,
            message: "Webhook processing failed.",
        });
    }
};

export default razorpayWebhookController;
