
import dotenv from "dotenv";
import { v2 as cloudinary } from "cloudinary";

dotenv.config();

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

if (!cloudName || !apiKey || !apiSecret) {
  console.error("Cloudinary configuration is incomplete.");

  console.error("Cloudinary environment status:", {
    cloudNameLoaded: Boolean(cloudName),
    apiKeyLoaded: Boolean(apiKey),
    apiSecretLoaded: Boolean(apiSecret),
  });
} else {
  console.log("Cloudinary configuration loaded successfully.");
}

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
});

export default cloudinary;
