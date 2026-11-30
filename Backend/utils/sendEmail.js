import { EMAIL_SENDER, EMAIL_REPLY_TO } from "./emailIdentity.js";
import Brevo from "@getbrevo/brevo";

// Initialize Brevo client
const brevoClient = new Brevo.TransactionalEmailsApi();
brevoClient.authentications["apiKey"].apiKey = process.env.BREVO_API_KEY;

// Example: sending transactional email
export const sendResetEmail = async ({ to, name, resetLink }) => {
  try {
    const emailData = {
      sender: EMAIL_SENDER,
      replyTo: EMAIL_REPLY_TO,
      to: [{ email: to, name: name || "User" }],
      subject: "Password Reset Request",
      htmlContent: `
        <h2>Password Reset Request</h2>
        <p>Hi ${name || "User"},</p>
        <p>Click <a href="${resetLink}" target="_blank">here</a> to reset your password. Expires in 1 hour.</p>
      `,
    };

    await brevoClient.sendTransacEmail(emailData);
    console.log("✅ Reset email sent successfully");
  } catch (err) {
    console.error("❌ Brevo send email error:", err);
    throw err;
  }
};
