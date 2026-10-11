import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config({
    path: "./.env"
});

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
});

const sendOutageNotification = async (
    recipientEmail,
    monitorName,
    url,
    status,
    outageTime,
    failureReason
) => {
    try {
        const info = await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: recipientEmail,
            subject: `🚨 Monitor Down: ${monitorName}`,
            text: `
Your monitored service is DOWN.

Monitor: ${monitorName}
URL: ${url}
Status: ${status}
Outage Started At: ${outageTime}
Failure Reason: ${failureReason}
            `
        });

        console.log("Outage notification sent:", info.messageId);
        return true;
    } catch (error) {
        console.error("Failed to send outage notification:", error);
        return false;
    }
};

const sendRecoveryNotification = async (
    recipientEmail,
    monitorName,
    url,
    status,
    recoveryTime,
    duration
) => {
    try {
        const info = await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: recipientEmail,
            subject: `✅ Monitor Recovered: ${monitorName}`,
            text: `
Your monitored service has recovered.

Monitor: ${monitorName}
URL: ${url}
Status: ${status}
Recovered At: ${recoveryTime}
Downtime Duration: ${duration} seconds
            `
        });

        console.log("Recovery notification sent:", info.messageId);
        return true;
    } catch (error) {
        console.error("Failed to send recovery notification:", error);
        return false;
    }
};


export { sendOutageNotification, sendRecoveryNotification };