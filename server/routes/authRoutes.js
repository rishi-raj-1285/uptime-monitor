import { Router } from "express";
import { signUp } from "../services/authService.js";

const router = Router();

router.post("/signup", async (req, res) => {
    try {
        const result = await signUp(req.body);
        res.status(201).json(result);
    } catch (error) {
        const statusCode = error.statusCode ?? 500;

        if (statusCode === 500) {
            console.error("Signup failed:", error);
            return res.status(500).json({
                message: "Internal server error"
            });
        }

        return res.status(statusCode).json({
            message: error.message
        });
    }
});

export default router;