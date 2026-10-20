import { Router } from "express";
import { signUp } from "../services/authService.js";

const router = Router();

router.post("/signup", async (req, res) => {
    try {
        const result = await signUp(req.body);
        res.status(201).json(result);
    } catch (error) {
        if (error.message === "All fields are important") {
            res.status(400).json({ message: error.message });
        } else if (error.message === "User already exists") {
            res.status(409).json({ message: error.message });
        } else {
            console.error("Signup failed:", error);
            res.status(500).json({
                message: "Internal server error"
            });
        }
    }
});

export default router;