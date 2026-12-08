
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import fs from "fs";
import path from "path";

import Invoice from "../../model/invoice.model.js";
import CustomerModel from "../../model/customer.model.js";
import sendMail from "../../config/mail/sendMail.js";

const BRAND = {
    red: "#E31B23",
    dark: "#202124",
    muted: "#6B7280",
    light: "#F5F6F7",
    line: "#E5E7EB",
    green: "#16834A",
    paleGreen: "#EAF7EF",
    white: "#FFFFFF",
};

const LOGO_PATH = path.join(
    process.cwd(),
    "src",
    "assets",
    "utkalyn-logo.jpeg"
);

const money = (currency, amount) =>
    `${currency || "INR"} ${Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const safeText = (value, fallback = "N/A") =>
    value === undefined || value === null || value === ""
        ? fallback
        : String(value);

const drawSectionTitle = (doc, title, x, y) => {
    doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor(BRAND.muted)
        .text(title.toUpperCase(), x, y, {
            characterSpacing: 0.8,
        });
};

// ======================================
// GENERATE PROFESSIONAL PDF INVOICE
// ======================================

const generateInvoicePDF = async (invoice) => {
    const qrPayload = [
        "UTKALYN KITCHEN - PAYMENT INVOICE",
        `Invoice Number: ${invoice.invoiceNumber}`,
        `Invoice Date: ${new Date(invoice.invoiceDate).toLocaleDateString("en-IN")}`,
        `Customer: ${invoice.customerName}`,
        `Amount: ${money(invoice.currency, invoice.amount)}`,
        `Payment Status: ${String(invoice.paymentStatus).toUpperCase()}`,
        `Payment ID: ${safeText(invoice.razorpayPaymentId)}`,
        "This QR contains invoice information only; it is not a payment verification link.",
    ].join("\n");

    const qrBuffer = await QRCode.toBuffer(qrPayload, {
        type: "png",
        errorCorrectionLevel: "M",
        margin: 1,
        width: 240,
        color: {
            dark: "#202124",
            light: "#FFFFFF",
        },
    });

    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({
                size: "A4",
                margins: {
                    top: 38,
                    bottom: 42,
                    left: 42,
                    right: 42,
                },
                bufferPages: true,
                info: {
                    Title: `Utkalyn Kitchen Invoice ${invoice.invoiceNumber}`,
                    Author: "Utkalyn Kitchen",
                    Subject: "Payment receipt",
                },
            });

            const chunks = [];

            doc.on("data", (chunk) => chunks.push(chunk));

            doc.on("end", () => {
                resolve(Buffer.concat(chunks));
            });

            doc.on("error", reject);

            const left = 42;
            const right = 553;
            const width = right - left;

            // HEADER
            doc.save();

            doc
                .roundedRect(left, 38, width, 112, 12)
                .fill(BRAND.red);

            if (fs.existsSync(LOGO_PATH)) {
                doc.image(LOGO_PATH, left + 17, 52, {
                    fit: [78, 78],
                    align: "center",
                    valign: "center",
                });
            } else {
                doc
                    .circle(left + 56, 94, 37)
                    .fill(BRAND.white);

                doc
                    .font("Helvetica-Bold")
                    .fontSize(12)
                    .fillColor(BRAND.red)
                    .text("UK", left + 37, 87, {
                        width: 38,
                        align: "center",
                    });
            }

            doc
                .font("Helvetica-Bold")
                .fontSize(21)
                .fillColor(BRAND.white)
                .text("UTKALYN KITCHEN", left + 112, 62, {
                    width: 300,
                });

            doc
                .font("Helvetica")
                .fontSize(9)
                .fillColor("#FFE8E8")
                .text("GOOD FOOD. HAPPY LIFE.", left + 113, 91);

            doc
                .font("Helvetica-Bold")
                .fontSize(10)
                .fillColor(BRAND.white)
                .text("PAYMENT RECEIPT", left + 113, 113);

            doc.restore();

            // INVOICE NUMBER AND STATUS
            const topY = 169;

            doc
                .font("Helvetica-Bold")
                .fontSize(19)
                .fillColor(BRAND.dark)
                .text("INVOICE", left, topY);

            doc
                .font("Helvetica")
                .fontSize(9)
                .fillColor(BRAND.muted)
                .text(
                    `Invoice No. ${invoice.invoiceNumber}`,
                    left,
                    topY + 29
                );

            doc
                .roundedRect(right - 83, topY - 1, 83, 25, 12)
                .fill(BRAND.paleGreen);

            doc
                .font("Helvetica-Bold")
                .fontSize(9)
                .fillColor(BRAND.green)
                .text("✓ PAID", right - 83, topY + 7, {
                    width: 83,
                    align: "center",
                });

            doc
                .font("Helvetica")
                .fontSize(9)
                .fillColor(BRAND.muted)
                .text(
                    `Invoice Date: ${new Date(invoice.invoiceDate).toLocaleDateString("en-IN")}`,
                    right - 190,
                    topY + 31,
                    {
                        width: 190,
                        align: "right",
                    }
                );

            // TOTAL AMOUNT CARD
            const amountY = 226;

            doc
                .roundedRect(left, amountY, width, 78, 9)
                .fill(BRAND.light);

            doc
                .font("Helvetica")
                .fontSize(9)
                .fillColor(BRAND.muted)
                .text("TOTAL AMOUNT PAID", left + 17, amountY + 15);

            doc
                .font("Helvetica-Bold")
                .fontSize(23)
                .fillColor(BRAND.dark)
                .text(
                    money(invoice.currency, invoice.amount),
                    left + 17,
                    amountY + 34
                );

            doc
                .font("Helvetica")
                .fontSize(8)
                .fillColor(BRAND.green)
                .text(
                    "Payment successfully received",
                    right - 190,
                    amountY + 47,
                    {
                        width: 173,
                        align: "right",
                    }
                );

            // CUSTOMER AND SUBSCRIPTION PANELS
            const panelY = 326;
            const panelW = 247;
            const panelH = 118;

            doc
                .roundedRect(left, panelY, panelW, panelH, 8)
                .lineWidth(0.8)
                .strokeColor(BRAND.line)
                .stroke();

            doc
                .roundedRect(
                    left + panelW + 17,
                    panelY,
                    panelW,
                    panelH,
                    8
                )
                .lineWidth(0.8)
                .strokeColor(BRAND.line)
                .stroke();

            drawSectionTitle(
                doc,
                "Billed to",
                left + 14,
                panelY + 14
            );

            doc
                .font("Helvetica-Bold")
                .fontSize(11)
                .fillColor(BRAND.dark)
                .text(
                    safeText(invoice.customerName, "Customer"),
                    left + 14,
                    panelY + 36,
                    {
                        width: panelW - 28,
                    }
                );

            doc
                .font("Helvetica")
                .fontSize(8.5)
                .fillColor(BRAND.muted)
                .text(
                    safeText(invoice.customerEmail),
                    left + 14,
                    panelY + 57,
                    {
                        width: panelW - 28,
                    }
                )
                .text(
                    `Phone: ${safeText(invoice.customerPhone)}`,
                    left + 14,
                    panelY + 76,
                    {
                        width: panelW - 28,
                    }
                );

            const secondX = left + panelW + 17;

            drawSectionTitle(
                doc,
                "Subscription details",
                secondX + 14,
                panelY + 14
            );

            doc
                .font("Helvetica-Bold")
                .fontSize(11)
                .fillColor(BRAND.dark)
                .text(
                    safeText(invoice.packageName, "Subscription"),
                    secondX + 14,
                    panelY + 36,
                    {
                        width: panelW - 28,
                    }
                );

            doc
                .font("Helvetica")
                .fontSize(8.5)
                .fillColor(BRAND.muted)
                .text(
                    `Payment method: ${safeText(invoice.paymentMethod, "Razorpay")}`,
                    secondX + 14,
                    panelY + 60,
                    {
                        width: panelW - 28,
                    }
                )
                .text(
                    "Payment status: Successfully paid",
                    secondX + 14,
                    panelY + 79,
                    {
                        width: panelW - 28,
                    }
                );

            // PAYMENT DETAILS
            const tableY = 470;

            drawSectionTitle(doc, "Payment details", left, tableY);

            const rowY = tableY + 23;

            doc
                .roundedRect(left, rowY, width, 28, 5)
                .fill(BRAND.light);

            doc
                .font("Helvetica-Bold")
                .fontSize(8)
                .fillColor(BRAND.muted)
                .text("TRANSACTION", left + 12, rowY + 10)
                .text("REFERENCE", left + 260, rowY + 10);

            doc
                .font("Helvetica")
                .fontSize(8)
                .fillColor(BRAND.dark)
                .text("Razorpay Order ID", left + 12, rowY + 42)
                .text(
                    safeText(invoice.razorpayOrderId),
                    left + 260,
                    rowY + 42,
                    {
                        width: 235,
                    }
                );

            doc
                .moveTo(left, rowY + 61)
                .lineTo(right, rowY + 61)
                .lineWidth(0.6)
                .strokeColor(BRAND.line)
                .stroke();

            doc
                .font("Helvetica")
                .fontSize(8)
                .fillColor(BRAND.dark)
                .text("Razorpay Payment ID", left + 12, rowY + 73)
                .text(
                    safeText(invoice.razorpayPaymentId),
                    left + 260,
                    rowY + 73,
                    {
                        width: 235,
                    }
                );

            doc
                .moveTo(left, rowY + 92)
                .lineTo(right, rowY + 92)
                .lineWidth(0.6)
                .strokeColor(BRAND.line)
                .stroke();

            // TOTAL PAID
            const totalY = rowY + 108;

            doc
                .font("Helvetica-Bold")
                .fontSize(11)
                .fillColor(BRAND.dark)
                .text("TOTAL PAID", left + 12, totalY);

            doc
                .font("Helvetica-Bold")
                .fontSize(13)
                .fillColor(BRAND.red)
                .text(
                    money(invoice.currency, invoice.amount),
                    right - 190,
                    totalY - 2,
                    {
                        width: 178,
                        align: "right",
                    }
                );

            // QR CODE
            const qrY = totalY + 43;

            doc
                .roundedRect(left, qrY, width, 102, 8)
                .lineWidth(0.8)
                .strokeColor(BRAND.line)
                .stroke();

            doc.image(qrBuffer, left + 13, qrY + 10, {
                fit: [80, 80],
            });

            doc
                .font("Helvetica-Bold")
                .fontSize(9)
                .fillColor(BRAND.dark)
                .text(
                    "SCAN TO VIEW INVOICE DETAILS",
                    left + 108,
                    qrY + 22
                );

            doc
                .font("Helvetica")
                .fontSize(8)
                .fillColor(BRAND.muted)
                .text(
                    "This QR code contains your invoice number, payment reference,\namount and payment status for your records.",
                    left + 108,
                    qrY + 42,
                    {
                        width: 350,
                        lineGap: 3,
                    }
                );

            // FOOTER
            const footerY = qrY + 119;

            doc
                .font("Helvetica-Bold")
                .fontSize(9)
                .fillColor(BRAND.dark)
                .text(
                    "Thank you for choosing Utkalyn Kitchen!",
                    left,
                    footerY,
                    {
                        width,
                        align: "center",
                    }
                );

            doc
                .font("Helvetica")
                .fontSize(7.5)
                .fillColor(BRAND.muted)
                .text(
                    "This document acknowledges payment received. No GST has been charged or separately represented.",
                    left,
                    footerY + 17,
                    {
                        width,
                        align: "center",
                    }
                );

            doc
                .font("Helvetica")
                .fontSize(7.5)
                .fillColor(BRAND.muted)
                .text(
                    "Computer-generated invoice • No signature required",
                    left,
                    footerY + 31,
                    {
                        width,
                        align: "center",
                    }
                );

            doc.end();

        } catch (error) {
            reject(error);
        }
    });
};

// ======================================
// GENERATE AND SEND CUSTOMER INVOICE
// ======================================

const generateAndSendInvoice = async ({
    payment,
    subscription,
}) => {
    if (!payment || !subscription) {
        throw new Error(
            "Payment and subscription details are required."
        );
    }

    if (payment.status !== "paid") {
        throw new Error(
            "Invoice can only be generated for successful payments."
        );
    }

    // FIND CUSTOMER
    const customer = await CustomerModel.findById(
        payment.customerId
    );

    if (!customer) {
        throw new Error("Customer not found.");
    }

    const deliveryDetails =
        payment.checkoutSnapshot?.deliveryDetails || {};

    const customerName =
        deliveryDetails.fullName?.trim() ||
        customer.fullName ||
        "Customer";

    const customerEmail =
        deliveryDetails.email?.trim().toLowerCase() ||
        customer.email?.trim().toLowerCase();

    const customerPhone =
        deliveryDetails.phone?.trim() ||
        customer.phone ||
        "";

    if (!customerEmail) {
        throw new Error(
            "Customer email address is not available."
        );
    }

    // FIND EXISTING INVOICE
    let invoice = await Invoice.findOne({
        paymentId: payment._id,
    });

    // CREATE INVOICE
    if (!invoice) {
        const invoiceNumber =
            `UTK-INV-${new Date().getFullYear()}-${payment._id
                .toString()
                .slice(-8)
                .toUpperCase()}`;

        try {
            invoice = await Invoice.create({
                invoiceNumber,

                customerId: payment.customerId,
                paymentId: payment._id,
                subscriptionId: subscription._id,

                customerName,
                customerEmail,
                customerPhone,

                packageName:
                    payment.packageSnapshot?.name ||
                    "Subscription",

                amount: Number(payment.amount),
                currency: payment.currency || "INR",

                paymentMethod:
                    payment.paymentMethod || "Razorpay",

                razorpayOrderId:
                    payment.razorpayOrderId || "",

                razorpayPaymentId:
                    payment.razorpayPaymentId || "",

                paymentStatus: "paid",
                invoiceDate: payment.paidAt || new Date(),
            });

        } catch (error) {
            if (error.code === 11000) {
                invoice = await Invoice.findOne({
                    paymentId: payment._id,
                });
            } else {
                throw error;
            }
        }
    }

    if (!invoice) {
        throw new Error("Unable to create invoice.");
    }

    // UPDATE CUSTOMER EMAIL DETAILS
    if (!invoice.customerEmail) {
        invoice.customerEmail = customerEmail;
        invoice.customerName = customerName;
        invoice.customerPhone = customerPhone;

        await invoice.save();
    }

    // PREVENT DUPLICATE EMAIL
    if (invoice.emailSentAt) {
        console.log(
            "Invoice already emailed:",
            invoice.invoiceNumber
        );

        return invoice;
    }

    // GENERATE PDF
    const pdfBuffer = await generateInvoicePDF(invoice);

    // SEND EMAIL WITH PDF ATTACHMENT
    await sendMail(
        invoice.customerEmail,

        `Utkalyn Kitchen - Invoice ${invoice.invoiceNumber}`,

        `
            <div style="
                max-width:600px;
                margin:auto;
                padding:24px;
                background:#f4f4f5;
                font-family:Arial,sans-serif;
            ">
                <div style="
                    background:#ffffff;
                    border-radius:12px;
                    overflow:hidden;
                ">
                    <div style="
                        background:#E31B23;
                        padding:25px;
                        text-align:center;
                        color:#ffffff;
                    ">
                        <h1 style="margin:0;font-size:23px;">
                            UTKALYN KITCHEN
                        </h1>
                        <p style="margin:8px 0 0;">
                            PAYMENT RECEIPT
                        </p>
                    </div>

                    <div style="padding:28px;color:#202124;">
                        <h2 style="margin-top:0;">
                            Payment successful!
                        </h2>

                        <p>
                            Hello <strong>${customerName}</strong>,
                        </p>

                        <p>
                            Thank you for choosing Utkalyn Kitchen.
                            We have successfully received your
                            subscription payment.
                        </p>

                        <p>
                            <strong>Invoice:</strong>
                            ${invoice.invoiceNumber}
                        </p>

                        <p>
                            <strong>Package:</strong>
                            ${invoice.packageName}
                        </p>

                        <p>
                            <strong>Amount paid:</strong>
                            ${money(invoice.currency, invoice.amount)}
                        </p>

                        <p>
                            Your branded PDF invoice is attached
                            to this email.
                        </p>

                        <p style="margin-top:28px;">
                            Thank you for being our customer!
                        </p>
                    </div>
                </div>
            </div>
        `,

        [
            {
                filename: `${invoice.invoiceNumber}.pdf`,
                content: pdfBuffer,
                contentType: "application/pdf",
            },
        ]
    );

    // MARK EMAIL AS SENT
    invoice.emailSentAt = new Date();

    await invoice.save();

    console.log(
        "INVOICE GENERATED AND EMAILED SUCCESSFULLY:",
        invoice.invoiceNumber
    );

    return invoice;
};

export default generateAndSendInvoice;
