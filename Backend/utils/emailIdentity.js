// Single source of truth for the From / Reply-To identity on every customer email.
// The address must be verified as a sender in Brevo. Set BREVO_EMAIL / BREVO_REPLY_TO in .env.
// Getters are used so values are read after dotenv has loaded.
const DEFAULT_ADDRESS = "tamilfilmsweden@gmail.com";
const name = () => process.env.BREVO_NAME || "Sweden Tamil Film";

export const EMAIL_SENDER = {
  get name() { return name(); },
  get email() { return process.env.BREVO_EMAIL || DEFAULT_ADDRESS; },
  toJSON() { return { name: this.name, email: this.email }; },
};

export const EMAIL_REPLY_TO = {
  get name() { return name(); },
  get email() { return process.env.BREVO_REPLY_TO || process.env.BREVO_EMAIL || DEFAULT_ADDRESS; },
  toJSON() { return { name: this.name, email: this.email }; },
};
