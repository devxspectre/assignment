import z from "zod";

export const ExperienceSchema = z.object({
  title: z.string().trim(),
  description: z.string().trim(),
  duration: z.number().int().positive(),
  maxSlots: z.number().int().positive(),
  locationId: z.number().int().positive(),
});

export type Experience = z.infer<typeof ExperienceSchema>;

export const BookingSchema = z.object({
  locationId: z.string().trim().regex(/^\d+$/, { message: "Location ID must be a number" }),
  experienceId: z.string().trim().regex(/^\d+$/, { message: "Experience ID must be a number" }),
  bookingDate: z.preprocess((arg) => {
    if (typeof arg === "string") return new Date(arg);
    return arg;
  }, z.date().min(new Date(), { message: "Booking date must be today or in the future" })),
  bookingSlot: z.string().trim().min(1, { message: "Booking slot is required" }), // Time slot for the booking (e.g., "10:00", "14:00")
});

export type Booking = z.infer<typeof BookingSchema>;

// Promo code validation schema
export const PromoValidationSchema = z.object({
  code: z.string().trim().min(1, { message: "Promo code is required" }),
});

export type Promo = z.infer<typeof PromoValidationSchema>;
