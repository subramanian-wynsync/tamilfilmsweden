import LegalPage, { LegalSection } from "./LegalPage";

const sections: LegalSection[] = [
  {
    title: "1. General Terms",
    paragraphs: [
      "Welcome to Sweden Tamil Film!",
      "By booking or purchasing movie tickets through our website, www.tamilfilm.se, you agree to these Terms & Conditions.",
      "We recommend that you read these terms carefully before completing your booking.",
    ],
  },
  {
    title: "2. Ticket Booking",
    bullets: [
      "Customers must provide accurate contact information when making a booking.",
      "Customers are responsible for selecting the correct movie, screening date, time, ticket category, and seat.",
      "A booking is considered confirmed once payment has been received and a booking confirmation has been issued.",
      "Unpaid bookings will remain under Pending Payment status until payment has been completed.",
    ],
  },
  {
    title: "3. Payment Terms",
    bullets: [
      "Customers must complete payment using one of the available payment methods.",
      "Payment instructions will be provided during the booking process or in the booking confirmation email.",
      "Customers who choose to pay later must complete payment within 48 hours (2 days) of making the booking, unless an earlier payment deadline has been specified.",
      "Bookings made less than 48 hours before the screening must be paid before the screening begins, within the payment deadline communicated to the customer.",
    ],
  },
  {
    title: "4. Cancellation and Refund Policy",
    paragraphs: ["4.1 Customer Cancellations"],
    bullets: [
      "Customers may request cancellation and a refund at least 48 hours (2 days) before the scheduled movie screening.",
      "Cancellation requests must be submitted by email to tamilfilmsweden@gmail.com.",
      "Cancellations made at least 48 hours before the screening are eligible for a refund.",
      "Cancellations made less than 48 hours before the screening are generally not eligible for a refund.",
      "Refunds will normally be processed using the original payment method, where possible.",
      "These conditions do not affect customers' mandatory rights under applicable consumer protection laws.",
    ],
    after: [
      "4.2 No Refund Within 48 Hours",
      "Sweden Tamil Film generally does not offer refunds if a customer cancels a ticket less than 48 hours before the scheduled screening. This also applies when a customer is unable to attend for personal reasons. Exceptions may be made in accordance with applicable law or by special agreement with Sweden Tamil Film.",
    ],
  },
  {
    title: "5. Cancellation of Unpaid Bookings",
    paragraphs: ["Sweden Tamil Film reserves the right to cancel unpaid bookings under the following circumstances:"],
    bullets: [
      "Payment has not been received within 48 hours after the booking was made.",
      "The customer has not responded to payment reminders.",
      "The customer has not confirmed the booking after being contacted.",
      "The payment deadline communicated to the customer has expired.",
    ],
    after: [
      "When an unpaid booking is cancelled, the reserved seats may be released and made available to other customers.",
      "Sweden Tamil Film is not responsible for holding an unpaid reservation after the payment deadline has expired.",
    ],
  },
  {
    title: "6. Booking Changes and Ticket Categories",
    bullets: [
      "Customers are responsible for checking their booking details before confirming their reservation.",
      "If a customer accidentally selects the wrong ticket category, such as Adult instead of Extra Seat, they may contact Sweden Tamil Film to request a correction.",
      "Ticket category changes are subject to availability and approval.",
      "Any price difference must be paid or refunded, depending on the change.",
      "Updated booking details will be provided once the change has been completed.",
    ],
  },
  {
    title: "7. Changes or Cancellation of Movie Screenings",
    bullets: [
      "Sweden Tamil Film reserves the right to change or cancel a movie screening due to circumstances beyond its reasonable control.",
      "If a screening is cancelled by Sweden Tamil Film, customers will be offered a refund or an alternative screening in accordance with applicable law.",
      "Customers will be notified using the contact information provided during booking.",
    ],
  },
  {
    title: "8. Booking Confirmations and Communication",
    paragraphs: ["Customers may receive emails regarding:"],
    bullets: [
      "Booking confirmations",
      "Payment confirmations",
      "Payment reminders",
      "Booking changes or cancellations",
      "Important information about movie screenings",
    ],
    after: [
      "All official booking-related emails will be sent from: tamilfilmsweden@gmail.com",
      "Customers are responsible for providing a valid email address and checking their inbox, including spam or junk folders.",
      "Promotional emails will be sent in accordance with applicable marketing and data protection regulations.",
    ],
  },
  {
    title: "9. Customer Responsibilities",
    paragraphs: ["Customers are responsible for:"],
    bullets: [
      "Arriving at the cinema at least 30 minutes before the movie starts.",
      "Presenting a valid ticket or booking confirmation when requested.",
      "Following the cinema's rules and safety instructions.",
      "Outside food and drinks are not permitted inside the cinema.",
      "Providing accurate booking and contact information.",
    ],
    after: ["Late arrival does not automatically entitle customers to a refund."],
  },
  {
    title: "10. Privacy and Personal Data",
    paragraphs: [
      "Sweden Tamil Film processes customers' personal information to manage bookings, administer payments, and communicate with customers.",
      "Personal data is handled in accordance with applicable data protection laws, including the European Union's General Data Protection Regulation (GDPR).",
      "Further information is available in our Privacy Policy at www.tamilfilm.se/privacy-policy.",
    ],
  },
  {
    title: "11. Contact Information",
    paragraphs: [
      "For questions regarding bookings, cancellations, refunds, or payments, please contact us.",
      "Sweden Tamil Film · Email: tamilfilmsweden@gmail.com · Website: www.tamilfilm.se",
    ],
  },
  {
    title: "12. Acceptance of Terms & Conditions",
    paragraphs: [
      "By completing a booking, customers confirm that they have read and accepted these Terms & Conditions.",
      "These terms are subject to mandatory consumer protection laws and other applicable Swedish legislation.",
    ],
  },
];

const Terms = () => <LegalPage title="Terms & Conditions" lastUpdated="9 November 2026" sections={sections} />;

export default Terms;
