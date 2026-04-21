import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
    },
  });

  const PORT = 3000;

  // Python Bridge
  const pythonProcess = spawn("python", ["sign_engine.py"]);
  
  const readline = await import("readline");
  const rl = readline.createInterface({
    input: pythonProcess.stdout,
    terminal: false
  });

  rl.on("line", (line) => {
    const result = line.trim();
    if (result) {
      try {
        const parsed = JSON.parse(result);
        io.emit("sign_detected", parsed);
      } catch (e) {
        console.log("Python Output Parsing Error:", result);
      }
    }
  });

  pythonProcess.stderr.on("data", (data) => {
    console.error(`Python Error: ${data}`);
  });

  io.on("connection", (socket) => {
    console.log("Client connected");
    
    socket.on("landmarks", (data) => {
      // Send landmarks to Python for processing
      pythonProcess.stdin.write(JSON.stringify(data) + "\n");
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected");
    });
  });

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
