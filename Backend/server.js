require('dotenv').config();
const app = require('./src/app');
const { createServer } = require("http");
const { Server } = require("socket.io");
const { generateResponse } = require('./src/service/ai.service');
const { text } = require('stream/consumers');
const cors = require('cors');

app.use(cors()); /* Enable CORS for all routes. This allows the server to accept requests from different origins, which is necessary for the client-side application to communicate with the server without running into cross-origin issues. */  


const httpServer = createServer(app);
const io = new Server(httpServer, { 
  cors: {
    origin:"http://localhost:5173/",
  }
 });

const chatHistory = []; /* This array will store the history of chat messages. Each message can be an object containing the user's prompt and the AI's response. */


io.on("connection", (socket) => {
  console.log('a user connected');

  

  socket.on("ai-message", async(data)=>{  /* Listen for "ai-message" events from the client. The `data` object should contain the prompt sent by the user. */
    console.log("Received prompt: ", data);

    chatHistory.push({
       role: "user",
     parts: [{ text: data.prompt }]
      }); /* Add the user's prompt to the chat history. */

      const response= await generateResponse(chatHistory);

    chatHistory.push({
       role: "model",
        parts: [{ text: response }]
      }); /* Add the AI's response to the chat history. */

    socket.emit("ai-message-response", { response }); /* Send the AI-generated response back to the client using the "ai-message-response" event. The response is sent as an object with a `response` property. */
  });
});


httpServer.listen(3000, () => {
  console.log('Server is running on port 3000');
});