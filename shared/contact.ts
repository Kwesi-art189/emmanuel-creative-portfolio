import { z } from "zod";

export const contactProjectTypes = [
  "Branding",
  "Print",
  "Digital Media",
  "Other",
] as const;

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  message: z.string().trim().min(10).max(3000),
  projectType: z
    .union([z.enum(contactProjectTypes), z.literal("")])
    .optional()
    .default(""),
  website: z.string().max(200).optional().default(""),
});

export type ContactInput = z.infer<typeof contactSchema>;
