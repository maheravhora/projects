require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = process.env.PORT || 5000;
const FASTAPI_URL = process.env.FASTAPI_URL || 'http://localhost:8000';

// Middleware
app.use(cors());
app.use(morgan('dev')); // Professional logging

// Root health check for the gateway
app.get('/', (req, res) => {
    res.json({ message: 'Verisight AI Gateway is running', target: FASTAPI_URL });
});

// Proxy all /api requests to FastAPI
app.use('/api', createProxyMiddleware({
    target: FASTAPI_URL,
    changeOrigin: true,
    pathRewrite: (path, req) => {
        return `/api${req.url}`;
    },
    onProxyReq: (proxyReq, req, res) => {
        // Log forwarding (Morgan already logs the incoming, this is for debugging the target)
        // console.log(`[Proxy] Forwarding ${req.method} ${req.originalUrl} to ${FASTAPI_URL}${req.originalUrl}`);
    },
    onError: (err, req, res) => {
        console.error('[Proxy Error]', err);
        res.status(502).json({ error: 'Gateway Error: Unable to reach the backend service.' });
    }
}));

// Proxy /uploads requests to FastAPI to serve static files (like student images)
app.use('/uploads', createProxyMiddleware({
    target: FASTAPI_URL,
    changeOrigin: true,
    pathRewrite: (path, req) => {
        return `/uploads${req.url}`;
    }
}));

// Start the gateway
app.listen(PORT, () => {
    console.log(`=================================`);
    console.log(`🚀 Gateway Server running on port ${PORT}`);
    console.log(`🔗 Proxying /api to ${FASTAPI_URL}`);
    console.log(`=================================`);
});
