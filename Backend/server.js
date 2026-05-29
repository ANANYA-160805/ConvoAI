require('dotenv').config();

const app = require('./src/app');
const { createServer } = require("http");
const { Server } = require("socket.io");
const cors = require('cors');

const { generateResponse } = require('./src/service/ai.service');

app.use(cors());

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

const chatHistory = [];

io.on("connection", (socket) => {

  console.log("a user connected");

  socket.on("ai-message", async (data) => {

    try {

      console.log("Received prompt:", data);

      if (!data || !data.prompt) {
        return socket.emit("ai-message-response", {
          response: "Prompt is required"
        });
      }

      chatHistory.push({
        role: "user",
        parts: [
          {
            text: data.prompt
          }
        ]
      });

      console.log("Chat History:", JSON.stringify(chatHistory, null, 2));

      const response = await generateResponse(chatHistory);

      chatHistory.push({
        role: "model",
        parts: [
          {
            text: response
          }
        ]
      });

      socket.emit("ai-message-response", {
        response
      });

    } catch (error) {

      console.log("Socket Error:", error.message);

      socket.emit("ai-message-response", {
        response: "Something went wrong"
      });
    }

  });

  socket.on("disconnect", () => {
    console.log("user disconnected");
  });

});

httpServer.listen(3000, () => {
  console.log("Server is running on port 3000");
});