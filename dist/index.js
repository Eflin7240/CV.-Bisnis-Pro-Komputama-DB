"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const database_1 = require("./config/database");
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const productRoutes_1 = __importDefault(require("./routes/productRoutes"));
const transactionRoutes_1 = __importDefault(require("./routes/transactionRoutes"));
const serviceRoutes_1 = __importDefault(require("./routes/serviceRoutes"));
const consignmentRoutes_1 = __importDefault(require("./routes/consignmentRoutes"));
const categoryRoutes_1 = __importDefault(require("./routes/categoryRoutes"));
const settingsRoutes_1 = __importDefault(require("./routes/settingsRoutes"));
const userRoutes_1 = __importDefault(require("./routes/userRoutes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
const allowedOrigins = [
    process.env.WEB_LOCAL_URL,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
].filter((origin) => Boolean(origin));
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        if (!origin) {
            callback(null, true);
            return;
        }
        const normalizedOrigin = origin.replace(/\/$/, '');
        const isAllowed = allowedOrigins.some((allowed) => allowed.replace(/\/$/, '') === normalizedOrigin);
        if (isAllowed || process.env.NODE_ENV !== 'production') {
            callback(null, true);
            return;
        }
        callback(new Error('Blocked by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express_1.default.json());
app.use('/uploads', express_1.default.static(path_1.default.join(__dirname, '../uploads')));
app.get('/', (req, res) => {
    res.json({ message: 'Backend Bisnis Pro Komputama berjalan!' });
});
app.use('/api/auth', authRoutes_1.default);
app.use('/api/products', productRoutes_1.default);
app.use('/api/transactions', transactionRoutes_1.default);
app.use('/api/services', serviceRoutes_1.default);
app.use('/api/consignment-notes', consignmentRoutes_1.default);
app.use('/api/categories', categoryRoutes_1.default);
app.use('/api/settings', settingsRoutes_1.default);
app.use('/api/users', userRoutes_1.default);
app.listen(PORT, async () => {
    console.log(`🚀 Server jalan di http://localhost:${PORT}`);
    await (0, database_1.testConnection)();
});
