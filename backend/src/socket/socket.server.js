const { Server } = require("socket.io");
const cookie = require("cookie");
const jwt = require("jsonwebtoken");
const usermodel = require("../models/usermodel");
const messagemodel = require("../models/messagemodel");
const { generateResponse, generatevector } = require("../service/ai.service");
const { createmomery, querymomery } = require("../service/vector.service");

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const connectedserver = (httpserver) => {
  const io = new Server(httpserver, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    const cookies = cookie.parseCookie(socket.handshake.headers?.cookie || "");
    if (!cookies.token) {
      return next(new Error("authentication error : token is not provide"));
    }
    try {
      const decode = jwt.verify(cookies.token, process.env.JWT_SCERET);
      const user = await usermodel.findById(decode.id);
      socket.user = user;
      next();
    } catch (error) {
      next(new Error("authentication error : token is not correct"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("ai-message", async (messageplayload) => {
      try {
        if (!messageplayload?.content || !messageplayload?.chat) {
          return socket.emit("ai-error", { message: "Message content and chat are required" });
        }

        // 1. Generate vector for the user's message
        const vector = await generatevector(messageplayload.content);
        console.log("User vector generated:", vector.length);

        // 2. Save user message to MongoDB
        await messagemodel.create({
          chat: messageplayload.chat,
          user: socket.user._id,
          content: messageplayload.content,
          role: "user",
        });

        // 3. Save user vector to Pinecone
        await createmomery({
          vector: vector,
          metadata: {
            chat: String(messageplayload.chat),
            user: String(socket.user._id),
          },
          messageid: String(Date.now()),
        });

        // 4. Fetch recent chat history
        const chatHistory = await messagemodel
          .find({
            chat: messageplayload.chat,
          })
          .sort({ createdAt: -1 })
          .limit(10);
        chatHistory.reverse();

        console.log("Chat history count:", chatHistory.length);

        // 5. Generate AI response from conversation history
        const historyPayload = chatHistory.map((item) => ({
          role: item.role === "model" ? "model" : "user",
          parts: [{ text: item.content }],
        }));

        const response = await generateResponse(historyPayload);
        console.log("AI Response:", response);

        // 6. Generate vector for AI response
        const resposevector = await generatevector(response);
        console.log("AI vector generated:", resposevector.length);

        // 7. Save model response to MongoDB
        await messagemodel.create({
          chat: messageplayload.chat,
          user: socket.user._id,
          content: response,
          role: "model",
        });

        // 8. Save AI response vector to Pinecone
        await createmomery({
          vector: resposevector,
          metadata: {
            chat: String(messageplayload.chat),
            user: String(socket.user._id),
          },
          messageid: String(Date.now()),
        });

        // 9. Send response back to frontend
        socket.emit("ai-response", {
          content: response,
          chat: messageplayload?.chat,
        });

      } catch (error) {
        console.error("Error processing ai-message:", error.message);
        socket.emit("ai-error", {
          message: error.message || "Failed to process message",
          chat: messageplayload?.chat,
        });
      }
    });
  });
};

module.exports = connectedserver;
