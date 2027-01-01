
import dotenv from "dotenv";
import app from "./app";
import connectDB from "./config/db";
import { createServer } from "http";
import { initializeSocket } from "./socket";

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    const httpServer = createServer(app);

    initializeSocket(httpServer);

    httpServer.listen(PORT, () => {
      console.log("----------------------------------");
      console.log("      CONNECTX BACKEND SERVER");
      console.log("----------------------------------");
      console.log(`Server running on port ${PORT}`);
      console.log(`Local URL: http://localhost:${PORT}`);
      console.log("Socket.IO initialized successfully");
      console.log("----------------------------------");
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
