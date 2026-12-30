import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { Monitor } from "../models/Monitor.js";
import mongoose from "mongoose";
import { Check } from "../models/Check.js";
import { Incident } from "../models/Incident.js";

const router = Router();
router.post("/", authMiddleware, async (req, res) =>{
    const { name, url, interval } = req.body;
    try {
        let errorMessages = [];
        if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
            errorMessages.push("Name must contain between 1 and 100 characters");
        }
        let parsedUrl;

        if (typeof url !== "string" || !url.trim()) {
            errorMessages.push("Invalid monitor URL");
        } else {
            try {
                parsedUrl = new URL(url);

                if (!["http:", "https:"].includes(parsedUrl.protocol)) {
                    errorMessages.push("Invalid monitor URL protocol");
                }
            } catch {
                errorMessages.push("Invalid monitor URL");
            }
        }
        
        if (!Number.isInteger(interval) || interval < 60 || interval > 86400) {
            errorMessages.push("Interval must be between 60 and 86400 seconds");
        }
        if (errorMessages.length > 0) {
            return res.status(400).json({ errors: errorMessages });
        }
        const monitor = new Monitor({
            userId: req.user.id,
            name: name.trim(),
            url: parsedUrl.toString(),
            interval,
            status: "PENDING",
            nextCheckAt: new Date(),
            consecutiveSuccesses: 0,
            consecutiveFailures: 0
        });

        await monitor.save();

        return res.status(201).json({
            message: "Monitor created successfully",
            monitor
        });
    } catch (error) {
        return res.status(500).json({ error: "Internal server error" });
    }
});

router.get("/", authMiddleware, async (req, res) => {
    try {
        const monitors = await Monitor.find({
            userId: req.user.id
        });

        return res.status(200).json({ monitors });

    } catch (error) {
        console.error("Error fetching monitors:", error);

        return res.status(500).json({
            error: "Internal server error"
        });
    }
});

router.get("/:id", authMiddleware, async (req, res) => {
    try {
        const monitor = await Monitor.findOne({
            _id: req.params.id,
            userId: req.user.id
        });

        if (!monitor) {
            return res.status(404).json({ error: "Monitor not found" });
        }

        return res.status(200).json({ monitor });
    } catch (error) {
        console.error("Error fetching monitor:", error);
        if (error.name === "CastError") {
            return res.status(400).json({
                error: "Invalid monitor ID"
            });
        }

        return res.status(500).json({
            error: "Internal server error"
        });
    }
});

router.patch("/:id", authMiddleware, async (req, res) => {
    try {
        // 1. Find monitor belonging to the authenticated user
        const monitor = await Monitor.findOne({
            _id: req.params.id,
            userId: req.user.id
        });

        if (!monitor) {
            return res.status(404).json({
                error: "Monitor not found"
            });
        }

        // 2. Read request body and prepare updates
        const body = req.body;
        const updates = {};
        let errorMessages = [];

        // 3. Validate name
        if (Object.hasOwn(body, "name")) {
            if (
                typeof body.name !== "string" ||
                !body.name.trim() ||
                body.name.trim().length > 100
            ) {
                errorMessages.push(
                    "Name must contain between 1 and 100 characters"
                );
            } else {
                updates.name = body.name.trim();
            }
        }

        // 4. Validate URL
        if (Object.hasOwn(body, "url")) {
            if (typeof body.url !== "string" || !body.url.trim()) {
                errorMessages.push("Invalid monitor URL");
            } else {
                try {
                    const parsedUrl = new URL(body.url);

                    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
                        errorMessages.push("Invalid monitor URL protocol");
                    } else {
                        updates.url = parsedUrl.toString();
                    }
                } catch {
                    errorMessages.push("Invalid monitor URL");
                }
            }
        }

        // 5. Validate interval
        if (Object.hasOwn(body, "interval")) {
            if (
                !Number.isInteger(body.interval) ||
                body.interval < 60 ||
                body.interval > 86400
            ) {
                errorMessages.push(
                    "Interval must be between 60 and 86400 seconds"
                );
            } else {
                updates.interval = body.interval;
            }
        }

        // 6. Reject invalid input
        if (errorMessages.length > 0) {
            return res.status(400).json({
                errors: errorMessages
            });
        }

        // 7. Reject empty updates
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                error: "No valid fields provided for update"
            });
        }

        // 8. Apply updates
        Object.assign(monitor, updates);

        await monitor.save();

        // 9. Return updated monitor
        return res.status(200).json({
            message: "Monitor updated successfully",
            monitor
        });

    } catch (error) {
        console.error("Error updating monitor:", error);

        if (error.name === "CastError") {
            return res.status(400).json({
                error: "Invalid monitor ID"
            });
        }

        return res.status(500).json({
            error: "Internal server error"
        });
    }
});

router.delete("/:id", authMiddleware, async (req, res) => {
    
    try{
        const session = await mongoose.startSession();
        session.startTransaction();
        const monitor = await Monitor.findOne({
            _id: req.params.id,
            userId: req.user.id
        }).session(session);
        if (!monitor) {
            await session.abortTransaction();

            return res.status(404).json({
                error: "Monitor not found"
            });
        }

        await Check.deleteMany({
            monitorId: monitor._id
        }).session(session);

        await Incident.deleteMany({
            monitorId: monitor._id
        }).session(session);

        await Monitor.deleteOne({
            _id: monitor._id
        }).session(session);

        await session.commitTransaction();

        return res.status(200).json({
            message: "Monitor and associated history deleted successfully"
        });

    } catch (error) {
        console.error("Error deleting monitor:", error);

        if (session.inTransaction()) {
            await session.abortTransaction();
        }

        if (error.name === "CastError") {
            return res.status(400).json({
                error: "Invalid monitor ID"
            });
        }

        return res.status(500).json({
            error: "Internal server error"
        });

    }finally {
        await session.endSession();
    }
});

export default router;