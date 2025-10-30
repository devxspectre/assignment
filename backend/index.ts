import express from "express";
import cors from "cors";
import {
  addBooking,
  getExperiences,
  getExperience,
  validatePromo,
} from "./controllers/db";
import { BookingSchema, ExperienceSchema } from "./types";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/experiences", async (req, res) => {
  const experiencesResponse = await getExperiences();
  if (!experiencesResponse.success) {
    return res.status(500).json({
      success: false,
      message: experiencesResponse.error || "Internal server error",
    });
  }
  return res.json({
    success: true,
    data: experiencesResponse.data,
  });
});

app.get("/experiences/:id", async (req, res) => {
  const experienceId = req.params.id;
  const experienceResponse = await getExperience(experienceId);
  if (!experienceResponse.success) {
    return res.status(500).json({
      success: false,
      message: experienceResponse.error || "Internal server error",
    });
  }
  return res.json({
    success: true,
    data: experienceResponse.data,
  });
});

app.post("/bookings", async (req, res) => {
  const parsedInputs = BookingSchema.safeParse(req.body);
  if (!parsedInputs.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid input types",
    });
  }
  const { locationId, experienceId, bookingDate, bookingSlot } =
    parsedInputs.data;
  const bookingResponse = await addBooking(
    locationId,
    experienceId,
    bookingDate,
    bookingSlot,
  );
  if (!bookingResponse.success) {
    return res.status(400).json({
      success: false,
      message: bookingResponse.error || "Error creating booking",
    });
  }
  return res.json({
    success: true,
    message: "Booking created successfully!",
    booking: bookingResponse.data,
  });
});

app.post("/promo/validate", async (req, res) => {
  const { code } = req.body;
  if (!code) {
    return res.status(400).json({
      success: false,
      message: "Promo code is required",
    });
  }
  const promoResponse = await validatePromo(code);
  if (promoResponse.success) {
    return res.json({
      success: true,
      valid: true,
      promo: promoResponse.data,
    });
  } else {
    return res.json({
      success: false,
      valid: false,
      message: "Invalid promo code",
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
