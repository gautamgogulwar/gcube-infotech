// Central site configuration. Business contact details that the owner may need to change
// (WhatsApp number, email, hours) are ALSO editable at runtime from Admin → Settings;
// the values here are only the build-time defaults.

export const site = {
  name: "G-Cube Infotech",
  shortName: "G-Cube",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://gcube-infotech.web.app").replace(/\/$/, ""),
  description:
    "Refurbished laptops in Pune, Maharashtra. Browse current stock, compare specifications and enquire directly on WhatsApp. Backed by Laxmi Computer Services, Chandrapur.",
  location: "Pune, Maharashtra, India",
  locationShort: "Pune, Maharashtra",
  association: {
    name: "Laxmi Computer Services",
    location: "Chandrapur, Maharashtra",
  },
  defaultWhatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/\D/g, ""),
  defaultEmail: (process.env.NEXT_PUBLIC_BUSINESS_EMAIL || "").trim().toLowerCase(),
  generalWhatsappMessage:
    "Hi G-Cube Infotech! I'd like to know more about the laptops you currently have available.",
} as const;
