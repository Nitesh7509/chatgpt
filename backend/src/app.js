const express = require("express")
const  authroute  = require("./routes/user.routes")
const chatroute = require("./routes/chat.routes")
const cookiesparser = require("cookie-parser")
const app = express()
app.set("trust proxy", 1)

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean)

app.use((req, res, next) => {
  const origin = req.headers.origin ? req.headers.origin.replace(/\/+$/, "") : ""
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin)
    res.setHeader("Access-Control-Allow-Credentials", "true")
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS")
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization")
  }
  if (req.method === "OPTIONS") {
    return res.sendStatus(204)
  }
  next()
})


app.use(express.urlencoded({extended:true}))
app.use(express.json())
app.use(cookiesparser())

app.use("/user",authroute)
app.use("/chat",chatroute)
module.exports = app