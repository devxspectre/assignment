import { PrismaClient } from "../generated/prisma/client";

const prisma = new PrismaClient();

// GET /experiences - Return list of experiences
export async function getExperiences() {
  try {
    const experiences = await prisma.experience.findMany({
      include: {
        location: true
      }
    });
    return { success: true, data: experiences };
  } catch (e) {
    console.error("Error in fetching experiences", e);
    return { success: false, error: e instanceof Error ? e.message : "Unknown error" };
  }
}

// GET /experiences/:id - Return details and slot availability
export async function getExperience(id: string) {
  try {
    // Get the experience details
    const experience = await prisma.experience.findUnique({
      where: {
        id: Number(id),
      },
      include: {
        location: true
      }
    });

    if (!experience) {
      return { success: false, error: "Experience not found" };
    }

    // Get all bookings for this experience (limiting to next 30 days for performance)
    const bookings = await prisma.booking.findMany({
      where: {
        experienceId: Number(id),
        bookingDate: {
          gte: new Date(),
          lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // Next 30 days
        }
      }
    });

    // Group bookings by date and slot
    const bookingsByDate: Record<string, string[]> = {};
    bookings.forEach(booking => {
      const dateStr = booking.bookingDate.toISOString().split('T')[0];
      if (!bookingsByDate[dateStr]) {
        bookingsByDate[dateStr] = [];
      }
      bookingsByDate[dateStr].push(booking.bookingSlot);
    });

    // Calculate available slots for each date (assuming some standard time slots)
    const dateSlots: Record<string, { available: boolean; slots: string[] }> = {};
    const next7Days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      next7Days.push(dateStr);
    }

    next7Days.forEach(dateStr => {
      const bookedSlots = bookingsByDate[dateStr] || [];
      // Generate standard time slots (e.g., every hour from 9AM to 5PM)
      const allPossibleSlots = [];
      for (let hour = 9; hour <= 17; hour++) {
        allPossibleSlots.push(`${hour.toString().padStart(2, '0')}:00`);
      }

      const availableSlots = allPossibleSlots.filter(slot => 
        !bookedSlots.includes(slot) && bookedSlots.length < experience.maxSlots
      );

      dateSlots[dateStr] = {
        available: availableSlots.length > 0,
        slots: availableSlots
      };
    });

    return { 
      success: true, 
      data: { 
        ...experience,
        slots: dateSlots
      } 
    };
  } catch (e) {
    console.error("Error in fetching experience", e);
    return { success: false, error: e instanceof Error ? e.message : "Unknown error" };
  }
}

// POST /bookings - Accept booking details and store them
export async function addBooking(locationId: string, experienceId: string, bookingDate: Date, bookingSlot: string) {
  try {
    // Check if the slot is already booked for this experience
    const existingBooking = await prisma.booking.findUnique({
      where: {
        experienceId_bookingDate_bookingSlot: {
          experienceId: Number(experienceId),
          bookingDate,
          bookingSlot
        }
      }
    });

    if (existingBooking) {
      return { success: false, error: "Slot already booked" };
    }

    const booking = await prisma.booking.create({
      data: {
        locationId: Number(locationId),
        experienceId: Number(experienceId),
        bookingDate,
        bookingSlot
      }
    });

    return { success: true, data: booking };
  } catch (e) {
    console.error("Error creating booking", e);
    return { success: false, error: e instanceof Error ? e.message : "Unknown error" };
  }
}

// POST /promo/validate - Validate promo codes
export async function validatePromo(code: string) {
  try {
    const promo = await prisma.promo.findFirst({
      where: {
        code,
        isActive: true
      }
    });

    if (promo) {
      return { 
        success: true, 
        data: {
          id: promo.id,
          code: promo.code,
          discountType: promo.discountType,
          discountValue: promo.discountValue
        }
      };
    } else {
      return { success: false, error: "Invalid or inactive promo code" };
    }
  } catch (e) {
    console.error("Error validating promo", e);
    return { success: false, error: e instanceof Error ? e.message : "Unknown error" };
  }
}
