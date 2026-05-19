require('dotenv').config();
const app = require('./src/app');
const { createServer } = require("http");
const { Server } = require("socket.io");
const { generateResponse } = require('./src/service/ai.service');


const httpServer = createServer(app);
const io = new Server(httpServer, { /* options */ });


io.on("connection", (socket) => {
  console.log('a user connected');

  

  socket.on("ai-message", async(data)=>{  /* Listen for "ai-message" events from the client. The `data` object should contain the prompt sent by the user. */
    console.log("Received prompt: ", data.prompt);
    const response= await generateResponse(data.prompt);
    console.log("AI response: ", response);
    socket.emit("ai-message-response", { response }); /* Send the AI-generated response back to the client using the "ai-message-response" event. The response is sent as an object with a `response` property. */
  });
});


httpServer.listen(3000, () => {
  console.log('Server is running on port 3000');
});