// import { Resend } from "resend";

// const resend = new Resend(process.env.RESEND_API_KEY);

// export const sendContactEmail = async (req, res) => {
//   const { name, email, message } = req.body;

//   if (!name || !email || !message) {
//     return res.status(400).json({ success: false, error: "All fields are required." });
//   }

//   try {
//     await resend.emails.send({
//       from: `${name} <noreply@tamilmovie.no>`, // verified sender
//       to: "tamilfilmsweden@gmail.com",
//       subject: `New message from ${name}`,
//       text: `${message}\n\nFrom: ${name} (${email})`,
//       html: `<p>${message}</p><p>From: <strong>${name}</strong> (${email})</p>`,
//     });

//     return res.status(200).json({ success: true, message: "Email sent successfully!" });
//   } catch (err) {
//     console.error(err);
//     return res.status(500).json({ success: false, error: "Failed to send email." });
//   }
// };

import { EMAIL_SENDER, EMAIL_REPLY_TO } from "../utils/emailIdentity.js";
import Brevo from "@getbrevo/brevo";

const brevoClient = new Brevo.TransactionalEmailsApi();
brevoClient.authentications["apiKey"].apiKey = process.env.BREVO_API_KEY;

export const sendContactEmail = async (req, res) => {
  const { name, email, message } = req.body;

  if (!name || !email || !message) {
    return res
      .status(400)
      .json({ success: false, error: "All fields are required." });
  }

  try {
    const emailData = {
      sender: EMAIL_SENDER,
      replyTo: EMAIL_REPLY_TO,
      to: [{ email: "tamilfilmsweden@gmail.com", name: "Sweden Tamil Flim Team" }],
      subject: `📩 New message from ${name}`,
      htmlContent: `
        <div style="font-family: Arial, sans-serif; background-color: #f5f5f5; padding: 20px;">
          <div style="max-width: 600px; margin: auto; background: white; border-radius: 8px; padding: 25px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
            <h2 style="color: #e50914; text-align: center;">New Contact Message</h2>
            <p style="font-size: 15px; color: #333; line-height: 1.6;">${message}</p>
            <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">
            <p style="font-size: 14px; color: #555;">From: <strong>${name}</strong> (${email})</p>
          </div>
        </div>
      `,
      textContent: `${message}\n\nFrom: ${name} (${email})`,
    };

    await brevoClient.sendTransacEmail(emailData);

    return res
      .status(200)
      .json({ success: true, message: "Email sent successfully!" });
  } catch (err) {
    console.error("❌ Brevo contact email error:", err.response?.data || err.message);
    return res
      .status(500)
      .json({ success: false, error: "Failed to send email." });
  }
};
