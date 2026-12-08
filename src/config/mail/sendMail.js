import transporter from "../nodemailer.config.js";


const sendMail = async (
  to,
  subject,
  html,
  attachments = []
) => {
  try {
    if (!to) {
      throw new Error("Recipient email is required.");
    }

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to,
      subject,
      html,
      attachments,
    };

    const info = await transporter.sendMail(mailOptions);

    console.log("==================================");
    console.log("EMAIL SENT SUCCESSFULLY ✅");
    console.log("TO:", to);
    console.log("SUBJECT:", subject);
    console.log("MESSAGE ID:", info.messageId);
    console.log("==================================");

    return info;

  } catch (error) {
    console.error("EMAIL SEND FAILED ❌");
    console.error(error);

    throw error;
  }
};

export default sendMail;
export { sendMail };
