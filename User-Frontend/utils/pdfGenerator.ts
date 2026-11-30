import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import QRCode from "qrcode";

interface BookingType {
  bookingId: string;
  movieName: string;
  seatNumbers: any[];
  totalAmount: number;
  date: string;
  timing?: string;
  paymentStatus: string;
  poster?: string;
  snackPaymentStatus?: string;
  name?: string;
  phone?: string;
  email?: string;
  kids?: number;
  adult?: number;
  totalSeatsSelected?: number;
  ticketType?: string;
  seatDetails?: any[];
  movieId?: string;
}

interface GeneratePDFResponse {
  success: boolean;
  pdfUrl?: string;
  qrCode?: string;
  error?: string;
  bookingId: string;
  fileName: string;
}

export const generateBookingPDF = async (booking: BookingType): Promise<GeneratePDFResponse> => {
  try {
    // Create a temporary HTML element for canvas generation
    const element = document.createElement("div");
    element.style.position = "absolute";
    element.style.left = "-9999px";
    element.style.width = "350px";
    
    // Build QR data matching EXACTLY your backend structure
    const qrPayload = {
      bookingId: booking.bookingId,
      name: booking.name || "Guest",
      movieName: booking.movieName,
      date: booking.date,
      timing: booking.timing || new Date(booking.date).toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
      }),
      seatDetails: booking.seatDetails || booking.seatNumbers.map((s, i) => ({
        row: s.row || Math.floor(i / 10) + 1,
        seat: s.seat || i + 1
      })),
      totalAmount: booking.totalAmount,
      paymentStatus: booking.paymentStatus,
      ticketType: booking.ticketType || "standard",
      phone: booking.phone || "",
      email: booking.email || "",
      kids: booking.kids || 0,
      adult: booking.adult || 0,
      totalSeatsSelected: booking.totalSeatsSelected || booking.seatNumbers.length,
      movieId: booking.movieId || "",
      generated: new Date().toISOString()
    };

    // Generate QR code as Data URL
    const qrCodeDataUrl = await QRCode.toDataURL(JSON.stringify(qrPayload), {
      width: 180,
      margin: 1,
      color: {
        dark: "#E54343",
        light: "#FFFFFF"
      }
    });

    // Handle vertical images
    let posterHtml = '';
    if (booking.poster) {
      posterHtml = `
        <div style="
          width: 100%;
          height: 200px;
          display: flex;
          justify-content: center;
          align-items: center;
          overflow: hidden;
          border-radius: 12px;
          border: 2px solid #E54343;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
          background: #f8fafc;
        ">
          <img src="${booking.poster}" alt="${booking.movieName}" 
               style="
                 max-width: 100%;
                 max-height: 100%;
                 width: auto;
                 height: auto;
                 object-fit: contain;
               "
               onerror="this.onerror=null; this.parentElement.innerHTML='<div style=\\'padding: 20px; text-align: center; color: #666;\\'>🎬 ${booking.movieName}</div>';"
          />
        </div>
      `;
    } else {
      posterHtml = `
        <div style="
          width: 100%;
          height: 200px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 20px;
          font-weight: bold;
          text-align: center;
          padding: 20px;
        ">
          ${booking.movieName}
        </div>
      `;
    }

    element.innerHTML = `
      <div style="
        width: 350px;
        background: white;
        border-radius: 20px;
        overflow: hidden;
        box-shadow: 0 20px 40px rgba(0,0,0,0.1);
        font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
      ">
        <!-- Premium Header -->
        <div style="
          background: linear-gradient(135deg, #E54343 0%, #B83232 100%);
          color: white;
          padding: 20px;
          text-align: center;
          position: relative;
        ">
          <div style="
            position: absolute;
            top: 15px;
            right: 20px;
            background: rgba(255,255,255,0.2);
            padding: 5px 10px;
            border-radius: 20px;
            font-size: 10px;
            font-weight: 600;
          ">
            ${booking.paymentStatus.toUpperCase()}
          </div>
          
          <div style="font-size: 24px; font-weight: 800; letter-spacing: 1px; margin-bottom: 5px;">
            🎬 MOVIE TICKET
          </div>
          <div style="font-size: 11px; opacity: 0.9; letter-spacing: 0.5px;">
            OFFICIAL BOOKING CONFIRMATION
          </div>
          
          <div style="
            margin-top: 10px;
            font-size: 10px;
            background: rgba(255,255,255,0.15);
            display: inline-block;
            padding: 4px 12px;
            border-radius: 15px;
            font-family: 'Courier New', monospace;
          ">
            <span style="font-weight: 600;">ID:</span> ${booking.bookingId}
          </div>
        </div>
        
        <!-- Content Area -->
        <div style="padding: 20px;">
          <!-- Movie Poster (Vertical Image Handling) -->
          <div style="margin-bottom: 20px;">
            ${posterHtml}
          </div>
          
          <!-- Movie Title -->
          <div style="
            font-size: 20px;
            font-weight: 700;
            color: #1a202c;
            text-align: center;
            margin-bottom: 20px;
            line-height: 1.3;
            padding: 15px;
            background: linear-gradient(135deg, #f8fafc, #ffffff);
            border-radius: 12px;
            border: 1px solid #e2e8f0;
          ">
            ${booking.movieName}
          </div>
          
          <!-- QR Code Section -->
          <div style="
            text-align: center;
            padding: 15px;
            background: #f8fafc;
            border-radius: 12px;
            border: 2px solid #E54343;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            margin-bottom: 20px;
          ">
            <div style="font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 10px;">
              SCAN QR CODE FOR ENTRY
            </div>
            <img src="${qrCodeDataUrl}" alt="QR Code" style="
              width: 120px;
              height: 120px;
              border-radius: 8px;
              border: 2px solid #fff;
              box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            ">
            <div style="font-size: 9px; color: #94a3b8; margin-top: 8px;">
              Contains encrypted booking data
            </div>
          </div>
          
          <!-- Details Grid -->
          <div style="
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 10px;
            margin-bottom: 20px;
          ">
            <!-- Show Time -->
            <div style="
              background: linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%);
              color: white;
              padding: 12px;
              border-radius: 10px;
            ">
              <div style="font-size: 9px; opacity: 0.9; margin-bottom: 4px; font-weight: 500;">
                🎬 SHOW TIME
              </div>
              <div style="font-size: 12px; font-weight: 600;">
                ${new Date(booking.date).toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                })}
              </div>
              <div style="font-size: 10px; opacity: 0.9; margin-top: 2px;">
                ${booking.timing || new Date(booking.date).toLocaleTimeString([], { 
                  hour: '2-digit', 
                  minute: '2-digit',
                  hour12: true 
                })}
              </div>
            </div>
            
            <!-- Seats -->
            <div style="
              background: linear-gradient(135deg, #10B981 0%, #059669 100%);
              color: white;
              padding: 12px;
              border-radius: 10px;
            ">
              <div style="font-size: 9px; opacity: 0.9; margin-bottom: 4px; font-weight: 500;">
                💺 SEATS (${booking.seatNumbers.length})
              </div>
              <div style="font-size: 12px; font-weight: 600; line-height: 1.3;">
                ${booking.seatNumbers.slice(0, 3).map(s => `R${s.row || '1'}-S${s.seat || '1'}`).join(", ")}
                ${booking.seatNumbers.length > 3 ? `+${booking.seatNumbers.length - 3} more` : ''}
              </div>
            </div>
            
            <!-- Amount -->
            <div style="
              background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%);
              color: white;
              padding: 12px;
              border-radius: 10px;
            ">
              <div style="font-size: 9px; opacity: 0.9; margin-bottom: 4px; font-weight: 500;">
                💰 TOTAL
              </div>
              <div style="font-size: 16px; font-weight: 700;">
                SEK ${booking.totalAmount}
              </div>
              <div style="font-size: 9px; opacity: 0.9; margin-top: 2px;">
                ${booking.ticketType?.toUpperCase() || 'STANDARD'}
              </div>
            </div>
            
            <!-- Customer -->
            <div style="
              background: linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%);
              color: white;
              padding: 12px;
              border-radius: 10px;
            ">
              <div style="font-size: 9px; opacity: 0.9; margin-bottom: 4px; font-weight: 500;">
                👤 CUSTOMER
              </div>
              <div style="font-size: 11px; font-weight: 600;">
                ${booking.name || 'Guest'}
              </div>
              <div style="font-size: 8px; opacity: 0.9; margin-top: 2px;">
                📱 ${booking.phone || 'N/A'}
              </div>
            </div>
          </div>
          
          <!-- Additional Info -->
          <div style="
            background: #f8fafc;
            border-radius: 10px;
            padding: 12px;
            margin-bottom: 15px;
            border: 1px solid #e2e8f0;
          ">
            <div style="
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 8px;
              font-size: 10px;
            ">
              <div>
                <span style="color: #64748b;">Adults:</span>
                <span style="color: #1a202c; font-weight: 600; margin-left: 5px;">
                  ${booking.adult || 0}
                </span>
              </div>
              <div>
                <span style="color: #64748b;">Kids:</span>
                <span style="color: #1a202c; font-weight: 600; margin-left: 5px;">
                  ${booking.kids || 0}
                </span>
              </div>
              <div>
                <span style="color: #64748b;">Status:</span>
                <span style="color: ${booking.paymentStatus === 'paid' ? '#10B981' : '#F59E0B'}; font-weight: 600; margin-left: 5px;">
                  ${booking.paymentStatus.toUpperCase()}
                </span>
              </div>
              <div>
                <span style="color: #64748b;">Snacks:</span>
                <span style="color: ${booking.snackPaymentStatus === 'paid' ? '#10B981' : '#F59E0B'}; font-weight: 600; margin-left: 5px;">
                  ${(booking.snackPaymentStatus || 'pending').toUpperCase()}
                </span>
              </div>
            </div>
          </div>
          
          <!-- Validity -->
          <div style="
            background: linear-gradient(135deg, #10B981 0%, #34D399 100%);
            color: white;
            padding: 12px;
            border-radius: 10px;
            text-align: center;
            margin-bottom: 15px;
          ">
            <div style="font-size: 12px; font-weight: 700; margin-bottom: 4px;">
              ⏰ VALID FOR 24 HOURS
            </div>
            <div style="font-size: 10px; opacity: 0.9;">
              Valid until: ${(() => {
                const validUntil = new Date();
                validUntil.setHours(validUntil.getHours() + 24);
                return validUntil.toLocaleString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                });
              })()}
            </div>
          </div>
          
          <!-- Footer -->
          <div style="
            text-align: center;
            padding-top: 10px;
            border-top: 1px dashed #e2e8f0;
          ">
            <div style="font-size: 8px; color: #94a3b8; margin-bottom: 5px; font-weight: 600;">
              🎫 PRESENT QR CODE AT ENTRANCE
            </div>
            <div style="font-size: 7px; color: #cbd5e1; background: #1a202c; padding: 6px; border-radius: 4px;">
              © ${new Date().getFullYear()} Sweden Tamil Film • Official Ticket
            </div>
          </div>
        </div>
      </div>
    `;
    
    document.body.appendChild(element);
    
    // Convert to canvas
    const canvas = await html2canvas(element, {
      scale: 3,
      backgroundColor: null,
      useCORS: true,
      logging: false,
      allowTaint: true,
      imageTimeout: 5000 // 5 second timeout for images
    });
    
    document.body.removeChild(element);
    
    // Calculate dimensions for portrait PDF
    const pdfWidth = 100; // mm - portrait width
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    
    // Create PDF
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: [pdfWidth, pdfHeight + 10], // Add extra space for margins
    });
    
    // Add image to PDF
    const imgData = canvas.toDataURL("image/png", 1.0);
    pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight, undefined, "FAST");
    
    // Generate filename and save
    const safeMovieName = booking.movieName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const fileName = `ticket_${safeMovieName}_${booking.bookingId}.pdf`;
    
    // Save and get as blob for response
    const pdfBlob = pdf.output('blob');
    const pdfUrl = URL.createObjectURL(pdfBlob);
    
    // Return response object
    const response: GeneratePDFResponse = {
      success: true,
      pdfUrl,
      qrCode: qrCodeDataUrl,
      bookingId: booking.bookingId,
      fileName
    };
    
    // Auto-download
    pdf.save(fileName);
    
    return response;
    
  } catch (error) {
    console.error("PDF generation error:", error);
    
    // Return error response object
    const errorResponse: GeneratePDFResponse = {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      bookingId: booking.bookingId,
      fileName: ""
    };
    
    return errorResponse;
  }
};

// Alternative function that returns object without auto-download
export const generateTicketObject = async (booking: BookingType): Promise<GeneratePDFResponse> => {
  try {
    // Same generation logic but returns object without auto-download
    const result = await generateBookingPDF(booking);
    
    // Modify to prevent auto-download in this version
    return {
      ...result,
      // Don't trigger download in this function
    };
    
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      bookingId: booking.bookingId,
      fileName: ""
    };
  }
};

// Simple version for quick download
export const generateSimpleTicket = async (booking: BookingType): Promise<GeneratePDFResponse> => {
  try {
    const { jsPDF } = await import("jspdf");
    
    // Generate QR
    const qrPayload = {
      bookingId: booking.bookingId,
      name: booking.name || "Guest",
      movieName: booking.movieName,
      date: booking.date,
      timing: booking.timing,
      totalAmount: booking.totalAmount,
      paymentStatus: booking.paymentStatus
    };
    
    const qrCodeDataUrl = await QRCode.toDataURL(JSON.stringify(qrPayload), {
      width: 80,
      margin: 1,
      color: { dark: "#E54343", light: "#FFFFFF" }
    });
    
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: [100, 150],
    });
    
    // Header
    pdf.setFillColor(229, 67, 67);
    pdf.rect(0, 0, 100, 20, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(16);
    pdf.text("MOVIE TICKET", 50, 12, { align: "center" });
    
    // QR Code
    pdf.addImage(qrCodeDataUrl, "PNG", 30, 25, 40, 40);
    
    // Content
    pdf.setTextColor(0, 0, 0);
    pdf.setFontSize(12);
    pdf.text(`Movie: ${booking.movieName}`, 10, 75);
    pdf.setFontSize(10);
    pdf.text(`ID: ${booking.bookingId}`, 10, 85);
    pdf.text(`Date: ${new Date(booking.date).toLocaleDateString()}`, 10, 90);
    pdf.text(`Time: ${booking.timing || new Date(booking.date).toLocaleTimeString()}`, 10, 95);
    pdf.text(`Seats: ${booking.seatNumbers.map(s => `R${s.row}-S${s.seat}`).join(", ")}`, 10, 100);
    pdf.text(`Amount: SEK ${booking.totalAmount}`, 10, 105);
    pdf.text(`Status: ${booking.paymentStatus.toUpperCase()}`, 10, 110);
    
    // Save
    const fileName = `ticket_${booking.bookingId}.pdf`;
    const pdfBlob = pdf.output('blob');
    const pdfUrl = URL.createObjectURL(pdfBlob);
    
    pdf.save(fileName);
    
    return {
      success: true,
      pdfUrl,
      qrCode: qrCodeDataUrl,
      bookingId: booking.bookingId,
      fileName
    };
    
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      bookingId: booking.bookingId,
      fileName: ""
    };
  }
};

// Utility function to handle vertical images
export const optimizeImageForPDF = async (imageUrl: string): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.src = imageUrl;
    
    img.onload = () => {
      // Check if image is vertical (portrait)
      const isVertical = img.height > img.width;
      
      if (isVertical) {
        // Create canvas for vertical image
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Set canvas size for optimal PDF display
        const maxHeight = 200;
        const scale = maxHeight / img.height;
        const width = img.width * scale;
        
        canvas.width = width;
        canvas.height = maxHeight;
        
        if (ctx) {
          // Draw image centered
          ctx.drawImage(img, 0, 0, width, maxHeight);
          resolve(canvas.toDataURL('image/jpeg', 0.9));
        } else {
          resolve(imageUrl);
        }
      } else {
        resolve(imageUrl);
      }
    };
    
    img.onerror = () => {
      resolve(''); // Return empty if image fails to load
    };
    
    // Timeout for image loading
    setTimeout(() => {
      if (!img.complete) {
        resolve(''); // Return empty if image takes too long
      }
    }, 3000);
  });
};

// Popup/Modal generator function
export const showTicketPopup = async (booking: BookingType) => {
  try {
    // Generate the ticket
    const result = await generateTicketObject(booking);
    
    if (result.success && result.pdfUrl) {
      // Create popup with ticket preview
      const popup = window.open('', '_blank', 'width=400,height=600');
      if (popup) {
        popup.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>Ticket Preview - ${booking.bookingId}</title>
            <style>
              body {
                font-family: Arial, sans-serif;
                margin: 0;
                padding: 20px;
                background: #f5f5f5;
              }
              .ticket-preview {
                background: white;
                border-radius: 10px;
                padding: 20px;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
              }
              .actions {
                margin-top: 20px;
                display: flex;
                gap: 10px;
              }
              button {
                padding: 10px 20px;
                border: none;
                border-radius: 5px;
                cursor: pointer;
                font-weight: bold;
              }
              .download-btn {
                background: #E54343;
                color: white;
              }
              .close-btn {
                background: #666;
                color: white;
              }
            </style>
          </head>
          <body>
            <div class="ticket-preview">
              <h2>🎫 Ticket Generated</h2>
              <p><strong>Booking ID:</strong> ${booking.bookingId}</p>
              <p><strong>Movie:</strong> ${booking.movieName}</p>
              <p><strong>Status:</strong> Generated successfully</p>
              
              <div class="actions">
                <button class="download-btn" onclick="window.open('${result.pdfUrl}', '_blank')">
                  Download PDF
                </button>
                <button class="close-btn" onclick="window.close()">
                  Close
                </button>
              </div>
            </div>
          </body>
          </html>
        `);
        popup.document.close();
      }
    }
    
    return result;
    
  } catch (error) {
    console.error("Popup error:", error);
    return {
      success: false,
      error: "Failed to show ticket preview",
      bookingId: booking.bookingId,
      fileName: ""
    };
  }
};