const { Server } = require("socket.io");
const cookie = require("cookie");
const jwt = require("jsonwebtoken");
const usermodel = require("../models/usermodel");
const messagemodel = require("../models/messagemodel");
const { generateResponse, generatevector } = require("../service/ai.service");
const { createmomery, querymomery } = require("../service/vector.service");

const connectedserver = (httpserver) => {
  const io = new Server(httpserver, {});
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
       const vector = await generatevector(messageplayload.content);
      await messagemodel.create({
        chat: messageplayload.chat,
        user: socket.user._id,
        content: messageplayload.content,
        role: "user",
      });
       await createmomery({
        vector: vector,
        metadata: {
          chat: String(messageplayload.chat),
          user: String(socket.user._id),
        },
        messageid: String(Date.now()),
      });

      const response = await generateResponse(messageplayload.content);
      const resposevector = await generatevector(response);
      console.log(response);
      console.log(resposevector);
      await messagemodel.create({
        chat: messageplayload.chat,
        user: socket.user._id,
        content: response,
        role: "model",
      });
      await createmomery({
        vector: resposevector,
        metadata: {
          chat: String(messageplayload.content),
          user: String(socket.user._id),
        },
        messageid: String(Date.now()),
      });

      const chatHistory = await messagemodel
        .find({
          chat: messageplayload.chat,
        })
        .sort({ createdAt: -1 })
        .limit(10);
      chatHistory.reverse();

      console.log(chatHistory);
      socket.emit("ai-response", {
        content: response,
        chat: messageplayload?.chat,
      });
      socket.emit("ai-respose", {
        content: response,
        chat: messageplayload?.chat,
      });
    });
  });
};
module.exports = connectedserver;
