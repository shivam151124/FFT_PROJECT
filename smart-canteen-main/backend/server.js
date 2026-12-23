import "./config/env.js"
import express from "express"
import cors from "cors"
import { connectDB } from "./config/db.js"
import foodRouter from "./routes/foodRoute.js"
import userRouter from "./routes/userRoute.js"
import cartRouter from "./routes/cartRoute.js"
import orderRouter from "./routes/orderRoute.js"
import path from "path"
import { fileURLToPath } from 'url'

// Get directory name for ES modules
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

//app config
const app = express()
const port = Number(process.env.PORT) || 4000
const configuredOrigins = [
    process.env.FRONTEND_URL,
    process.env.ADMIN_URL
].filter(Boolean)
const localOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/

//middleware
app.use(express.json())
app.use(cors({
    origin: (origin, callback) => {
        if (!origin || configuredOrigins.includes(origin) || localOriginPattern.test(origin)) {
            callback(null, true)
            return
        }
        callback(new Error(`Origin ${origin} is not allowed by CORS`))
    },
    credentials: true
}))

// db connection
connectDB();

// api endpoints (these must come BEFORE static file serving)
app.use("/api/food",foodRouter)
app.use("/images",express.static('uploads')) 
app.use("/api/user",userRouter)
app.use("/api/cart",cartRouter)
app.use("/api/order",orderRouter)

// Serve static files for frontend and admin
if (process.env.NODE_ENV === 'production') {
    // Serve static files for admin panel (at /admin) - must come first
    app.use('/admin', express.static(path.join(__dirname, 'public/admin')))
    
    // Serve static files for frontend (at root)
    app.use(express.static(path.join(__dirname, 'public')))
    
    // Handle admin panel routes (React Router support)
    app.get('/admin', (req, res) => {
        res.sendFile(path.join(__dirname, 'public/admin/index.html'))
    })
    
    // Handle frontend SPA routes - must be AFTER all specific routes
    app.get('/', (req, res) => {
        res.sendFile(path.join(__dirname, 'public/index.html'))
    })
} else {
    app.get("/",(req,res)=>{
        res.send("API Working")
    })
}

app.listen(port,()=>{
    console.log(`Server Started on http://localhost:${port}`)
})

