import { EMAIL_SENDER, EMAIL_REPLY_TO } from "../utils/emailIdentity.js";
import SnackOrder from "../Models/snackOrderModel.js";
import { Resend } from "resend";

// ============= Cloudinary Configuration =============

const resend = new Resend(process.env.BREVO_API_KEY);


import Brevo from "@getbrevo/brevo";

const brevoClient = new Brevo.TransactionalEmailsApi();
brevoClient.authentications["apiKey"].apiKey = process.env.BREVO_API_KEY;

// export const placeSnackOrder = async (req, res) => {
//   try {
//     const {
//       userName,
//       userEmail,
//       userPhone,
//       bookingId,
//       Seats,
//       items,
//       totalAmount,
//       movieName,
//       showdate,
//       showTime,
//       userdetails,
//     } = req.body;

//     // ✅ Validation
//     if (
//       !userName ||
//       !userEmail ||
//       !bookingId ||
//       !Array.isArray(items) ||
//       items.length === 0 ||
//       !totalAmount ||
//       !movieName ||
//       !showdate ||
//       !showTime
//     ) {
//       return res
//         .status(400)
//         .json({ success: false, message: "Missing required fields" });
//     }

//     // ✅ Create order document
//     const order = new SnackOrder({
//       userName,
//       userEmail,
//       userPhone,
//       bookingId,
//       Seats,
//       items: items.map((i) => ({
//         snackId: i.snackId,
//         name: i.name,
//         price: i.price,
//         qty: i.qty,
//         lineTotal: i.lineTotal,
//       })),
//       totalAmount,
//       movieName,
//       showdate,
//       showTime,
//       userdetails,
//     });

//     await order.save();

//     const formattedSeats = userdetails.seatNumbers
//       .map((s) => `R${s.row}-S${s.seat}`)
//       .join(", ");

//     // ✅ Formatters
//     const formatDate = (date) => {
//       const d = new Date(date);
//       return d.toLocaleDateString("en-GB", {
//         day: "2-digit",
//         month: "short",
//         year: "numeric",
//       });
//     };

//     const formatTime = (time) => {
//       const [hour, minute] = time.split(":");
//       const date = new Date();
//       date.setHours(parseInt(hour), parseInt(minute));
//       return date.toLocaleTimeString("en-US", {
//         hour: "2-digit",
//         minute: "2-digit",
//         hour12: true,
//       });
//     };

//     // ✅ Build readable snacks list
//     const snacksHTML = items
//       .map(
//         (i) =>
//           `<tr><td>${i.name}</td><td style="text-align:center;">${i.qty}</td><td style="text-align:right;">SEK ${i.lineTotal}</td></tr>`
//       )
//       .join("");

//     // ✅ Email sending with Brevo
//     try {
//       const emailData = {
//         sender: { name: "Sweden Tamil Film", email: process.env.BREVO_EMAIL },
//         to: [{ email: userEmail }],
//         subject: `🎬 Booking Confirmation With Snacks — ${bookingId}`,
//         htmlContent: `
//           <div style="font-family: Arial, sans-serif; background-color: #f4f6fa; padding: 25px;">
//             <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
              
//               <div style="background: linear-gradient(135deg, #007bff, #00c6ff); color: white; text-align: center; padding: 18px 0;">
//                 <h2 style="margin: 0;">🎟️ Booking Confirmation</h2>
//                 <p style="margin: 0; font-size: 14px;">Booking ID: ${bookingId}</p>
//               </div>

//               <div style="padding: 25px; color: #333;">
//                 <p>Hi <strong>${userName}</strong>,</p>
//                 <p>Thank you for your booking! Here are your complete details:</p>

//                 <table style="width:100%; border-collapse: collapse; margin-top: 10px;">
//                   <tr><td><strong>🎬 Movie:</strong></td><td>${movieName}</td></tr>
//                   <tr><td><strong> Date:</strong></td><td>${formatDate(showdate)}</td></tr>
//                   <tr><td><strong> Time:</strong></td><td>${showTime}</td></tr>
//                   <tr><td><strong> Seats:</strong></td><td>${formattedSeats}</td></tr>
//                   <tr><td><strong> Phone:</strong></td><td>${userPhone || "N/A"}</td></tr>
//                   <tr><td><strong> Email:</strong></td><td>${userEmail}</td></tr>
//                 </table>

//                 <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;" />

//                 <h3 style="margin-bottom: 10px;">🍿 Snack Order Details</h3>
//                 <table style="width:100%; border-collapse: collapse;">
//                   <thead>
//                     <tr style="background: #f0f4ff; text-align:left;">
//                       <th style="padding: 8px;">Item</th>
//                       <th style="padding: 8px; text-align:center;">Qty</th>
//                       <th style="padding: 8px; text-align:right;">Total</th>
//                     </tr>
//                   </thead>
//                   <tbody>${snacksHTML}</tbody>
//                   <tfoot>
//                     <tr>
//                       <td colspan="2" style="text-align:right; padding:8px;"><strong>Total:</strong></td>
//                       <td style="text-align:right; padding:8px;"><strong>SEK ${totalAmount}</strong></td>
//                     </tr>
//                   </tfoot>
//                 </table>

//                 <p style="margin-top:20px; color:#555; font-size:13px;">
//                   Please show this email at the counter when collecting your snacks or tickets.
//                 </p>
//               </div>

//               <div style="background:#f1f1f1; text-align:center; padding:10px; font-size:12px; color:#666;">
//                 © ${new Date().getFullYear()} Sweden Tamil Film. All rights reserved.
//               </div>
//             </div>
//           </div>
//         `,
//       };

//       await brevoClient.sendTransacEmail(emailData);
//     } catch (emailErr) {
//       console.error("❌ Brevo email sending failed:", emailErr.response?.data || emailErr.message);
//     }

//     res.status(201).json({
//       success: true,
//       message:
//         "Snack order placed successfully and confirmation email sent!",
//       order,
//     });
//   } catch (error) {
//     console.error("❌ Error placing snack order:", error);
//     res.status(500).json({
//       success: false,
//       message: "Error placing order",
//       error: error.message,
//     });
//   }
// };



// ✅ Get all snack orders (for admin)


export const placeSnackOrder = async (req, res) => {
  try {
    const {
      userName,
      userEmail,
      userPhone,
      bookingId,
      Seats,
      items,
      totalAmount,
      movieName,
      showdate,
      showTime,
      userdetails,
    } = req.body;

    // Validate request body
    if (
      !userName ||
      !userEmail ||
      !bookingId ||
      !Array.isArray(items) ||
      items.length === 0 ||
      !totalAmount ||
      !movieName ||
      !showdate ||
      !showTime
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    const finalSeats = userdetails?.seatNumbers || Seats || [];

    // Create order
    const order = new SnackOrder({
      userName,
      userEmail,
      userPhone,
      bookingId,
      Seats: finalSeats, // Save seats properly
      items: items.map((i) => ({
        snackId: i.snackId,
        name: i.name,
        price: i.price,
        qty: i.qty,
        lineTotal: i.lineTotal,
      })),
      totalAmount,
      movieName,
      showdate,
      showTime,
      userdetails,
    });

    await order.save();

    // Convert seats UI format
    const formattedSeats = finalSeats
      .map((s) => `R${s.row}-S${s.seat}`)
      .join(", ");

    // Date formatter
    const formatDate = (date) => {
      const d = new Date(date);
      return d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    };

    // Time formatter
    const formatTime = (time) => {
      const [hour, minute] = time.split(":");
      const date = new Date();
      date.setHours(parseInt(hour), parseInt(minute));
      return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    };

    // Snacks table HTML
    const snacksHTML = items
      .map(
        (i) => `
        <tr>
          <td>${i.name}</td>
          <td style="text-align:center;">${i.qty}</td>
          <td style="text-align:right;">SEK ${i.lineTotal}</td>
        </tr>`
      )
      .join("");

    // Send email
    try {
      const emailData = {
        sender: EMAIL_SENDER,
        replyTo: EMAIL_REPLY_TO,
        to: [{ email: userEmail }],

        subject: `🎬 Booking Confirmation With Snacks — ${bookingId}`,

        htmlContent: `
          <div style="font-family: Arial, sans-serif; background-color:#f7f7f7; padding:20px;">
  <table style="max-width:600px; margin:0 auto; background-color:#ffffff; border-radius:10px; overflow:hidden; box-shadow:0 4px 10px rgba(0,0,0,0.1);">
    <tr>
      <td style="background: linear-gradient(90deg, #f43f5e, #be123c); text-align:center; padding:20px;">
        <h1 style="color:#ffffff; margin:0; font-size:24px;">Sweden Tamil Film</h1>
      </td>
    </tr>

    <tr>
      <td style="padding:20px;">
        <h2 style="color:#111827;">Booking Confirmed! 🎬</h2>
        <p>Hi <strong>${userName}</strong>,</p>
        <p>Thank you for your booking. Here are your booking details:</p>

        <table style="width:100%; margin-top:10px; border-collapse:collapse;">
          <tr>
            <td style="padding:5px 0;"><strong>Booking ID:</strong></td>
            <td style="padding:5px 0;">${bookingId}</td>
          </tr>
          <tr>
            <td style="padding:5px 0;"><strong>Movie:</strong></td>
            <td style="padding:5px 0;">${movieName}</td>
          </tr>
          <tr>
            <td style="padding:5px 0;"><strong>Date:</strong></td>
            <td style="padding:5px 0;">${formatDate(showdate)}</td>
          </tr>
          <tr>
            <td style="padding:5px 0;"><strong>Time:</strong></td>
            <td style="padding:5px 0;">${formatTime(showTime)}</td>
          </tr>
          <tr>
            <td style="padding:5px 0;"><strong>Seats:</strong></td>
            <td style="padding:5px 0;">${formattedSeats}</td>
          </tr>
          <tr>
            <td style="padding:5px 0;"><strong>Phone:</strong></td>
            <td style="padding:5px 0;">${userPhone || "N/A"}</td>
          </tr>
        </table>

        <hr style="margin:20px 0; border:none; border-top:1px solid #e5e7eb;"/>

        <h3 style="color:#111827;">Snacks Ordered</h3>
        <table style="width:100%; border-collapse:collapse; margin-top:10px;">
          <thead>
            <tr style="background-color:#f3f4f6;">
              <th style="text-align:left; padding:8px; border-bottom:1px solid #ddd;">Item</th>
              <th style="text-align:center; padding:8px; border-bottom:1px solid #ddd;">Qty</th>
              <th style="text-align:right; padding:8px; border-bottom:1px solid #ddd;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${snacksHTML}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="2" style="text-align:right; padding:8px; border-top:2px solid #ddd;"><strong>Total:</strong></td>
              <td style="text-align:right; padding:8px; border-top:2px solid #ddd;"><strong>SEK ${totalAmount}</strong></td>
            </tr>
          </tfoot>
        </table>

        <p style="margin-top:20px;">Please show this email when collecting your snacks.</p>
      </td>
    </tr>

    <tr>
      <td style="background-color:#f3f4f6; text-align:center; padding:15px; font-size:12px; color:#6b7280;">
        &copy; ${new Date().getFullYear()} Sweden Tamil Film. All rights reserved.
      </td>
    </tr>
  </table>
</div>

        `,
      };

      await brevoClient.sendTransacEmail(emailData);
    } catch (err) {
      console.error("Email send failed:", err.response?.data || err.message);
    }

    return res.status(201).json({
      success: true,
      message: "Snack order placed successfully",
      order,
    });
  } catch (error) {
    console.error("Error placing order:", error.message);
    res.status(500).json({
      success: false,
      message: "Error placing order",
      error: error.message,
    });
  }
};

export const getAllSnackOrders = async (req, res) => {
  try {
    const orders = await SnackOrder.find()
      .populate("items.snackId", "name category image") // optional
      .sort({ createdAt: -1 });

    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message,
    });
  }
};


// UPDATE SNACKS BY BOOKING ID
// export const updateSnacksByBookingId = async (req, res) => {
//   try {
//     const bookingId = req.params.bookingid;
//     const { items, totalAmount } = req.body;

//     if (!bookingId)
//       return res.status(400).json({ success: false, message: "Booking ID missing" });

//     if (!Array.isArray(items) || items.length === 0)
//       return res.status(400).json({ success: false, message: "No items provided" });

//     const updatedOrder = await SnackOrder.findOneAndUpdate(
//       { bookingId },
//       {
//         items: items.map((i) => ({
//           snackId: i.snackId,
//           name: i.name,
//           price: i.price,
//           qty: i.qty,
//           lineTotal: i.lineTotal,
//         })),
//         totalAmount,
//         updatedAt: new Date(),
//       },
//       { new: true } // return updated data
//     );

//     if (!updatedOrder) {
//       return res.status(404).json({
//         success: false,
//         message: "Order not found for this booking ID",
//       });
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Order Updated successfully",
//       order: updatedOrder,
//     });

//   } catch (err) {
//     console.error("Error updating snacks order", err);
//     res.status(500).json({
//       success: false,
//       message: "Internal server error",
//       error: err.message
//     });
//   }
// };

export const updateSnacksByBookingId = async (req, res) => {
  try {
    const bookingId = req.params.bookingid;
    const { items, totalAmount } = req.body;

    if (!bookingId)
      return res.status(400).json({ success: false, message: "Booking ID missing" });

    if (!Array.isArray(items) || items.length === 0)
      return res.status(400).json({ success: false, message: "No items provided" });

    // ✅ Check if order exists and payment status first
    const existingOrder = await SnackOrder.findOne({ bookingId });

    if (!existingOrder) {
      return res.status(404).json({
        success: false,
        message: "Order not found for this booking ID",
      });
    }

    // ✅ Prevent modification if already paid
    if (existingOrder.paymentStatus === "paid") {
      return res.status(403).json({
        success: false,
        message: "Cannot modify order — payment already completed.",
      });
    }

    // ✅ Proceed with update
    existingOrder.items = items.map((i) => ({
      snackId: i.snackId,
      name: i.name,
      price: i.price,
      qty: i.qty,
      lineTotal: i.lineTotal,
    }));
    existingOrder.totalAmount = totalAmount;
    existingOrder.updatedAt = new Date();

    const updatedOrder = await existingOrder.save();

    return res.status(200).json({
      success: true,
      message: "Order updated successfully",
      order: updatedOrder,
    });

  } catch (err) {
    console.error("Error updating snacks order", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message
    });
  }
};






// payment for snacks

// ✅ 1️⃣ Get snack orders by bookingId
export const getSnacksByBookingId = async (req, res) => {
  try {
    const { bookingid } = req.params;

    if (!bookingid)
      return res.status(400).json({ success: false, message: "Booking ID is required" });

    const orders = await SnackOrder.find({ bookingId: bookingid });

    if (!orders || orders.length === 0)
      return res.status(404).json({ success: false, message: "No snack orders found for this booking" });

    res.status(200).json({ success: true, orders });
  } catch (err) {
    console.error("Error fetching snacks by bookingId:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};



// ✅ Update snack payment status & send confirmation email
// export const updateSnackPaymentStatus = async (req, res) => {
//   try {
//     const { bookingid } = req.params;
//     const { collectorType, collectorId } = req.body;

//     if (!bookingid)
//       return res.status(400).json({ success: false, message: "Booking ID is required" });

//     const order = await SnackOrder.findOneAndUpdate(
//       { bookingId: bookingid },
//       {
//         paymentStatus: "paid",
//         collectorType: collectorType || "",
//         collectorId: collectorId || "",
//       },
//       { new: true }
//     );

//     if (!order)
//       return res.status(404).json({ success: false, message: "Snack order not found" });

//     // ✅ Email after payment update
//     try {
//       const formattedSeats = order.userdetails?.seatNumbers
//         ?.map((s) => `R${s.row}-S${s.seat}`)
//         ?.join(", ") || "N/A";

//       const snacksHTML = order.items
//         .map(
//           (i) =>
//             `<tr><td>${i.name}</td><td style="text-align:center;">${i.qty}</td><td style="text-align:right;">SEK ${i.lineTotal}</td></tr>`
//         )
//         .join("");

//       const formatDate = (date) =>
//         new Date(date).toLocaleDateString("en-GB", {
//           day: "2-digit",
//           month: "short",
//           year: "numeric",
//         });

//       const formatTime = (time) => {
//         const [hour, minute] = time.split(":");
//         const date = new Date();
//         date.setHours(parseInt(hour), parseInt(minute));
//         return date.toLocaleTimeString("en-US", {
//           hour: "2-digit",
//           minute: "2-digit",
//           hour12: true,
//         });
//       };

//       await resend.emails.send({
//         from: "Sweden Tamil Film <noreply@tamilmovie.no>",
//         to: order.userEmail,
//         subject: `🍿 Snack Payment Confirmed — ${order.bookingId}`,
//         html: `
//           <div style="font-family: Arial, sans-serif; background-color: #f4f6fa; padding: 25px;">
//             <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
              
//               <div style="background: linear-gradient(135deg, #28a745, #00c853); color: white; text-align: center; padding: 18px 0;">
//                 <h2 style="margin: 0;">✅ Snack Payment Confirmed</h2>
//                 <p style="margin: 0; font-size: 14px;">Booking ID: ${order.bookingId}</p>
//               </div>

//               <div style="padding: 25px; color: #333;">
//                 <p>Hi <strong>${order.userName}</strong>,</p>
//                 <p>Your snack payment has been received successfully! 🍿</p>

//                 <table style="width:100%; border-collapse: collapse; margin-top: 10px;">
//                   <tr><td><strong>🎬 Movie:</strong></td><td>${order.movieName}</td></tr>
//                   <tr><td><strong>📅 Date:</strong></td><td>${formatDate(order.showdate)}</td></tr>
//                   <tr><td><strong>🕒 Time:</strong></td><td>${order.showTime}</td></tr>
//                   <tr><td><strong>🎟️ Seats:</strong></td><td>${formattedSeats}</td></tr>
//                 </table>

//                 <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;" />

//                 <h3 style="margin-bottom: 10px;">Snack Order Summary</h3>
//                 <table style="width:100%; border-collapse: collapse;">
//                   <thead>
//                     <tr style="background: #f0f4ff; text-align:left;">
//                       <th style="padding: 8px;">Item</th>
//                       <th style="padding: 8px; text-align:center;">Qty</th>
//                       <th style="padding: 8px; text-align:right;">Total</th>
//                     </tr>
//                   </thead>
//                   <tbody>${snacksHTML}</tbody>
//                   <tfoot>
//                     <tr>
//                       <td colspan="2" style="text-align:right; padding:8px;"><strong>Total:</strong></td>
//                       <td style="text-align:right; padding:8px;"><strong>SEK ${order.totalAmount}</strong></td>
//                     </tr>
//                   </tfoot>
//                 </table>

//                 <p style="margin-top:20px; color:#555; font-size:13px;">
//                   Please show this email at the snack counter for collection.
//                 </p>
//               </div>

//               <div style="background:#f1f1f1; text-align:center; padding:10px; font-size:12px; color:#666;">
//                 © ${new Date().getFullYear()} Sweden Tamil Film. All rights reserved.
//               </div>
//             </div>
//           </div>
//         `,
//       });
//     } catch (emailErr) {
//       console.error("❌ Snack payment email failed:", emailErr.message);
//     }

//     res.status(200).json({
//       success: true,
//       message: "Payment marked as paid and confirmation email sent.",
//       updatedOrder: order,
//     });
//   } catch (err) {
//     console.error("Error updating snack payment:", err);
//     res.status(500).json({ success: false, message: "Server error" });
//   }
// };



export const updateSnackPaymentStatus = async (req, res) => {
  try {
    const { bookingid } = req.params;
    const { collectorType, collectorId, BankDetailSendBy } = req.body;

    if (!bookingid)
      return res
        .status(400)
        .json({ success: false, message: "Booking ID is required" });

    const order = await SnackOrder.findOneAndUpdate(
      { bookingId: bookingid },
      {
        paymentStatus: "paid",
        collectorType: collectorType || "",
        collectorId: collectorId || "",
         BankDetailSendBy :BankDetailSendBy,
      },
      { new: true }
    );

    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Snack order not found" });

    // ✅ Email after payment update
    try {
      const formattedSeats =
        order.userdetails?.seatNumbers
          ?.map((s) => `R${s.row}-S${s.seat}`)
          ?.join(", ") || "N/A";

      const snacksHTML = order.items
        .map(
          (i) =>
            `<tr><td>${i.name}</td><td style="text-align:center;">${i.qty}</td><td style="text-align:right;">SEK ${i.lineTotal}</td></tr>`
        )
        .join("");

      const formatDate = (date) =>
        new Date(date).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });

      const formatTime = (time) => {
        const [hour, minute] = time.split(":");
        const date = new Date();
        date.setHours(parseInt(hour), parseInt(minute));
        return date.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });
      };

      await brevoClient.sendTransacEmail({
        sender: EMAIL_SENDER,
        replyTo: EMAIL_REPLY_TO,
        to: [{ email: order.userEmail }],
        subject: `🍿 Snack Payment Confirmed — ${order.bookingId}`,
        htmlContent: `
          <div style="font-family: Arial, sans-serif; background-color: #f4f6fa; padding: 25px;">
            <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
              
              <div style="background: linear-gradient(135deg, #28a745, #00c853); color: white; text-align: center; padding: 18px 0;">
                <h2 style="margin: 0;">✅ Snack Payment Confirmed</h2>
                <p style="margin: 0; font-size: 14px;">Booking ID: ${order.bookingId}</p>
              </div>

              <div style="padding: 25px; color: #333;">
                <p>Hi <strong>${order.userName}</strong>,</p>
                <p>Your snack payment has been received successfully! 🍿</p>

                <table style="width:100%; border-collapse: collapse; margin-top: 10px;">
                  <tr><td><strong>🎬 Movie:</strong></td><td>${order.movieName}</td></tr>
                  <tr><td><strong>📅 Date:</strong></td><td>${formatDate(order.showdate)}</td></tr>
                  <tr><td><strong>🕒 Time:</strong></td><td>${order.showTime}</td></tr>
                  <tr><td><strong>🎟️ Seats:</strong></td><td>${formattedSeats}</td></tr>
                </table>

                <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;" />

                <h3 style="margin-bottom: 10px;">Snack Order Summary</h3>
                <table style="width:100%; border-collapse: collapse;">
                  <thead>
                    <tr style="background: #f0f4ff; text-align:left;">
                      <th style="padding: 8px;">Item</th>
                      <th style="padding: 8px; text-align:center;">Qty</th>
                      <th style="padding: 8px; text-align:right;">Total</th>
                    </tr>
                  </thead>
                  <tbody>${snacksHTML}</tbody>
                  <tfoot>
                    <tr>
                      <td colspan="2" style="text-align:right; padding:8px;"><strong>Total:</strong></td>
                      <td style="text-align:right; padding:8px;"><strong>SEK ${order.totalAmount}</strong></td>
                    </tr>
                  </tfoot>
                </table>

                <p style="margin-top:20px; color:#555; font-size:13px;">
                  Please show this email at the snack counter for collection.
                </p>
              </div>

              <div style="background:#f1f1f1; text-align:center; padding:10px; font-size:12px; color:#666;">
                © ${new Date().getFullYear()} Sweden Tamil Film. All rights reserved.
              </div>
            </div>
          </div>
        `,
      });
    } catch (emailErr) {
      console.error(
        "❌ Snack payment email failed:",
        emailErr.response?.data || emailErr.message
      );
    }

    res.status(200).json({
      success: true,
      message: "Payment marked as paid and confirmation email sent.",
      updatedOrder: order,
    });
  } catch (err) {
    console.error("Error updating snack payment:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};



export const markSnackAsUnpaid = async (req, res) => {
  try {
    const { bookingid } = req.params;
    const { collectorType = "Admin", collectorId = "admin" } = req.body;

    if (!bookingid)
      return res
        .status(400)
        .json({ success: false, message: "Booking ID is required" });

    const order = await SnackOrder.findOneAndUpdate(
      { bookingId: bookingid },
      {
        paymentStatus: "pending",
        collectorType,
        collectorId,
        BankDetailSendBy: "Unpaid",
      },
      { new: true }
    );

    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Snack order not found" });

    res.status(200).json({
      success: true,
      message: "Snack payment marked as unpaid",
      updatedOrder: order,
    });
  } catch (err) {
    console.error("Error marking snack as unpaid:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};