import LegalPage, { LegalSection } from "./LegalPage";
import { openCookieSettings } from "@/components/CookieConsent";

const sections: LegalSection[] = [
  {
    title: "1. Introduction",
    paragraphs: [
      'Sweden Tamil Film ("we," "us," or "our") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, store, and protect your personal information when you visit and use our website, www.tamilfilm.se.',
      "By accessing or using our website, you agree to the terms of this Privacy Policy.",
    ],
  },
  {
    title: "2. Information We Collect",
    paragraphs: ["Information You Provide — we may collect personal information that you voluntarily provide, including:"],
    bullets: [
      "Name",
      "Email address",
      "Phone number",
      "Information submitted through contact forms",
      "Information related to ticket bookings, event registrations, or inquiries",
    ],
    after: [
      "Information Collected Automatically — when you visit our website, we may automatically collect certain information, including: IP address, browser type and version, device information, pages visited, date and time of your visit, referral source, and cookie and usage data.",
    ],
  },
  {
    title: "3. How We Use Your Information",
    bullets: [
      "To provide and improve our services",
      "To process ticket bookings and event registrations",
      "To respond to inquiries and support requests",
      "To communicate updates, news, and upcoming events (where consent has been provided)",
      "To maintain website security and functionality",
      "To comply with legal obligations",
    ],
  },
  {
    title: "4. Legal Basis for Processing",
    paragraphs: ["We process personal data based on one or more of the following legal grounds:"],
    bullets: ["Your consent", "Performance of a contract", "Legitimate interests", "Compliance with legal obligations"],
  },
  {
    title: "5. Cookies",
    paragraphs: [
      "Our website may use cookies and similar technologies to improve user experience and analyze website traffic.",
      "You can control or disable cookies through your browser settings or through Cookie settings on this website. Please note that some features of the website may not function properly if cookies are disabled.",
    ],
  },
  {
    title: "6. Sharing of Personal Information",
    paragraphs: ["We do not sell, rent, or trade your personal information to third parties. We may share your information with:"],
    bullets: [
      "Payment service providers",
      "Website hosting and technical service providers",
      "Government authorities or regulatory bodies when required by law",
    ],
    after: [
      "All third-party providers are required to handle personal information securely and in accordance with applicable data protection laws.",
    ],
  },
  {
    title: "7. Data Retention",
    paragraphs: [
      "We retain personal information only for as long as necessary to fulfill the purposes outlined in this Privacy Policy or as required by law.",
      "When information is no longer needed, it will be securely deleted or anonymized.",
    ],
  },
  {
    title: "8. Data Security",
    paragraphs: [
      "We implement appropriate technical and organizational measures to protect personal information against unauthorized access, loss, misuse, alteration, or disclosure.",
      "However, no method of transmission over the internet is completely secure, and we cannot guarantee absolute security.",
    ],
  },
  {
    title: "9. Your Rights",
    paragraphs: ["Under the General Data Protection Regulation (GDPR), you have the right to:"],
    bullets: [
      "Access your personal data",
      "Request correction of inaccurate information",
      "Request deletion of your data",
      "Restrict processing of your data",
      "Object to processing",
      "Request data portability",
      "Withdraw your consent at any time",
    ],
    after: ["To exercise any of these rights, please contact us using the details below."],
  },
  {
    title: "10. Third-Party Links",
    paragraphs: [
      "Our website may contain links to third-party websites. We are not responsible for the privacy practices or content of such external websites.",
      "We encourage users to review the privacy policies of any third-party websites they visit.",
    ],
  },
  {
    title: "11. Changes to This Privacy Policy",
    paragraphs: [
      "We may update this Privacy Policy from time to time. Any changes will be posted on this page, and the updated version will become effective immediately upon publication.",
    ],
  },
  {
    title: "12. Contact Information",
    paragraphs: [
      "If you have any questions regarding this Privacy Policy or our handling of personal data, please contact us:",
      "Sweden Tamil Film · Website: www.tamilfilm.se · Email: tamilfilmsweden@gmail.com",
    ],
  },
  {
    title: "GDPR Compliance Statement",
    paragraphs: [
      "Sweden Tamil Film processes personal data in accordance with the General Data Protection Regulation (GDPR) and applicable Swedish data protection legislation.",
    ],
  },
];

const PrivacyPolicy = () => (
  <>
    <LegalPage title="Privacy Policy" lastUpdated="9 October 2026" sections={sections} />
    <div className="bg-white pb-12 text-center">
      <button
        onClick={openCookieSettings}
        className="rounded-full border border-gray-300 px-5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
      >
        Cookie settings
      </button>
    </div>
  </>
);

export default PrivacyPolicy;
