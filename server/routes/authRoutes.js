import { Router } from "express";
import { signUp, login } from "../services/authService.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = Router();

router.get("/me", authMiddleware, (req, res) =>{
    res.status(200).json({
        userId: req.user.id
    });
});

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

router.post("/login", async (req, res) => {
    try{
        const result = await login(req.body);
        res.status(200).json(result);
    }catch (error) {
        const statusCode = error.statusCode ?? 500;
        if (statusCode === 500) {
            console.error("Login failed:", error);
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