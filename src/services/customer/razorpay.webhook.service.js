
import Payment from "../../model/payment.model.js";

const processRazorpayWebhookService = async (event) => {
    if (event.event !== "payment.failed") {
        return {
            processed: false,
            message: "Event ignored.",
        };
    }

    const paymentEntity = event.payload?.payment?.entity;

    if (!paymentEntity?.id || !paymentEntity?.order_id) {
        throw new Error("Invalid Razorpay payment.failed payload.");
    }

    const failureReason = [
        paymentEntity.error_code,
        paymentEntity.error_description,
        paymentEntity.error_reason,
    ]
        .filter(Boolean)
        .join(" | ") || "Payment failed.";

    // Never allow a delayed failure webhook to overwrite a paid payment.
    const result = await Payment.updateOne(
        {
            razorpayOrderId: paymentEntity.order_id,
            status: { $in: ["created", "pending", "failed"] },
        },
        {
            $set: {
                status: "failed",
                razorpayPaymentId: paymentEntity.id,
                paymentMethod: paymentEntity.method || "",
                failedAt: new Date(),
                failureReason,
            },
        }
    );

    return {
        processed: result.modifiedCount > 0,
        message: result.modifiedCount > 0
            ? "Failed payment updated successfully."
            : "Payment not found, already paid, or already processed.",
    };
};

export default processRazorpayWebhookService;
