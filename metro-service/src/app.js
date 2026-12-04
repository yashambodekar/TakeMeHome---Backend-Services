
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import metroRoutes from "./routes/metro.routes.js";

dotenv.config();

const app = express();

const PORT = process.env.PORT || 3001;


// Global middleware

app.use(cors());

app.use(express.json({
    limit: "100kb"
}));


// Request logging middleware

app.use((req, res, next) => {

    const start = Date.now();

    res.on("finish", () => {

        const duration = Date.now() - start;

        console.log(
            `${req.method} ${req.originalUrl} ` +
            `${res.statusCode} - ${duration}ms`
        );
    });

    next();
});


// Health check

app.get("/health", (req, res) => {

    res.status(200).json({
        success: true,
        service: "metro-service",
        status: "UP",
        timestamp: new Date().toISOString()
    });
});


// Metro API routes

app.use("/api/metro", metroRoutes);


// Handle unknown endpoints

app.use((req, res) => {

    res.status(404).json({
        success: false,
        code: "ENDPOINT_NOT_FOUND",
        message: "Requested endpoint does not exist"
    });
});


// Global error handling middleware

app.use((err, req, res, next) => {

    console.error(err);

    if (res.headersSent) {
        return next(err);
    }

    if (err.type === "entity.parse.failed") {

        return res.status(400).json({
            success: false,
            code: "INVALID_JSON",
            message: "Invalid JSON request body"
        });
    }

    if (err.type === "entity.too.large") {

        return res.status(413).json({
            success: false,
            code: "PAYLOAD_TOO_LARGE",
            message: "Request body is too large"
        });
    }

    return res.status(500).json({
        success: false,
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong"
    });
});


// Start server

app.listen(PORT, "0.0.0.0", () => {

    console.log(
        `Metro Service running on port ${PORT}`
    );
});
