import dotenv from "dotenv";
dotenv.config();

import app from "./app";
import connectDB from "./config/database";
import seedAdmin from "./config/seedAdmin";
import { assertAuthConfig } from "./modules/auth/auth.service";

const PORT = process.env.PORT || 5000;

const startServer = async (): Promise<void> => {
  try {
    console.log("Starting server...");

    assertAuthConfig();
    console.log("Auth config OK");

    await connectDB();
    await seedAdmin();

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (error: unknown) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
