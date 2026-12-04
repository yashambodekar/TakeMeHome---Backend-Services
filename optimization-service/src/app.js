
import "dotenv/config";

import express from "express";

import cors from "cors";

import optimizationRoutes
    from "./routes/optimization.routes.js";


const app = express();

const PORT = process.env.PORT || 3003;


// Middlewares

app.use(cors());

app.use(express.json({
    limit: "100kb"
}));


// Request logging

app.use((req, res, next) => {

    const start = Date.now();

    res.on("finish", () => {

        console.log(

            `${req.method} ${req.path} ` +

            `${res.statusCode} ` +

            `${Date.now() - start}ms`
        );
    });

    next();
});


// Health endpoint

app.get("/health", (req, res) => {

    res.status(200).json({

        success: true,

        service: "optimization-service",

        status: "UP",

        timestamp: new Date().toISOString()
    });
});


// Optimization routes

app.use("/", optimizationRoutes);


// Unknown endpoint

app.use((req, res) => {

    res.status(404).json({

        error: "ENDPOINT_NOT_FOUND"
    });
});


// Error handling middleware

app.use((error, req, res, next) => {

    if (error.type === "entity.parse.failed") {

        return res.status(400).json({

            error: "INVALID_JSON"
        });
    }

    if (error.type === "entity.too.large") {

        return res.status(413).json({

            error: "PAYLOAD_TOO_LARGE"
        });
    }

    console.error(error.message);

    res.status(500).json({

        error: "INTERNAL_SERVER_ERROR"
    });
});


// Start server

app.listen(PORT, "0.0.0.0", () => {

    console.log(

        `Optimization Service running on port ${PORT}`
    );
});
