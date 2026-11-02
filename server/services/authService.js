import { User } from "../models/User.js";
import bcrypt from 'bcrypt';
import jwt from "jsonwebtoken";

async function hashPassword(plaintextPassword) {
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(plaintextPassword, saltRounds);
    return hashedPassword;
}

const signUp = async ({ name, email, password }) =>{
    if(!name || !email || !password){
        const error = new Error("All fields are important");
        error.statusCode = 400;
        throw error;
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if(existing){
        const error = new Error("User already exists");
        error.statusCode = 409;
        throw error;
    }
    const hashedPassword = await hashPassword(password);
    let user;
    try{
        user = await User.create({
            name,
            email: email.toLowerCase(),
            password: hashedPassword
        });
    }catch (error) {
        if (error.code === 11000) {
            const duplicateError = new Error("User already exists");
            duplicateError.statusCode = 409;
            throw duplicateError;
        } else {
            throw error;
        }
    }
    return { message: "User registered successfully", user: { id: user._id, email: user.email, name: user.name } };
    
}

const login = async ({ email, password }) =>{
    if(!email || !password){
        const error = new Error("All fields are important");
        error.statusCode = 400;
        throw error;
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    let isMatch;
    if(existing){
        isMatch = await bcrypt.compare(password, existing.password);
    }
    if(!existing || !isMatch){
        const error = new Error("Invalid credentials");
        error.statusCode = 401;
        throw error;
    }

    const payload = { id: existing._id};
    const secret = process.env.JWT_SECRET;
    const expiration = { expiresIn: "1h" };
    const token = jwt.sign(payload, secret, expiration);
    const user = { id: existing._id, email: existing.email, name: existing.name };
    const message = "Login successful";
    return { message, user, token };
}

export { signUp, login };