export const businessEmail = "Info.beautifulday1@gmail.com";
export type Enquiry = {
  name: string;
  email: string;
  category: string;
  design: string;
  details: string;
};

export function enquiryText(enquiry: Enquiry) {
  return [
    "Hello 29 Eleven Creative Designs,",
    "",
    "I'd like to enquire about a custom design.",
    `Name: ${enquiry.name.trim()}`,
    `Reply email: ${enquiry.email.trim()}`,
    `Category: ${enquiry.category}`,
    enquiry.design ? `Gallery inspiration: ${enquiry.design}` : "",
    "",
    "My idea:",
    enquiry.details.trim(),
  ]
    .filter(
      (line, index, all) => line !== "" || index === 1 || all[index - 1] !== ""
    )
    .join("\n");
}

export function enquiryUrl(enquiry: Enquiry) {
  const subject = `Custom design enquiry — ${enquiry.category}`;
  return `mailto:${businessEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(enquiryText(enquiry))}`;
}
