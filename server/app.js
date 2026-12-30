import express from "express";
import authRoutes from "./routes/authRoutes.js";
import monitorRoutes from "./routes/monitorRoutes.js";

const app = express();
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/monitors", monitorRoutes);

app.get('/', (req, res) => {
  res.send('Uptime Monitor API');
});
export default app;