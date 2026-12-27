
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');

const app = express();

// Connect MongoDB
connectDB();

// ===============================
// CORS CONFIGURATION
// ===============================

const allowedOrigins = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    ...(process.env.CLIENT_URL || '')
        .split(',')
        .map(url => url.trim())
        .filter(Boolean)
];

const corsOptions = {
    origin: function (origin, callback) {
        // Allow requests without an Origin header (Postman/server requests)
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        console.log('Blocked CORS origin:', origin);
        return callback(new Error('Origin not allowed by CORS'));
    },

    credentials: true,

    methods: [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS'
    ],

    allowedHeaders: [
        'Content-Type',
        'Authorization'
    ]
};

app.use(cors(corsOptions));

// ===============================
// MIDDLEWARE
// ===============================

app.use(helmet());

app.use(express.json({ limit: '10mb' }));

app.use(express.urlencoded({ extended: true }));

app.use(morgan('dev'));

// ===============================
// RATE LIMITING
// ===============================

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: {
        success: false,
        message: 'Too many requests. Please try again later.'
    }
});

app.use('/api', limiter);

// ===============================
// HEALTH CHECK
// ===============================

app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'EntreSkill Hub API v1.0',
        status: 'Running'
    });
});

// ===============================
// API ROUTES
// ===============================

app.use('/api/auth', require('./routes/auth'));

app.use('/api/users', require('./routes/users'));

app.use('/api/ideas', require('./routes/ideas'));

app.use('/api/roadmaps', require('./routes/roadmaps'));

app.use('/api/mentors', require('./routes/mentors'));

app.use('/api/admin', require('./routes/admin'));

// ===============================
// ERROR HANDLING
// ===============================

app.use((err, req, res, next) => {
    console.error('Server Error:', err.message);

    if (err.message === 'Origin not allowed by CORS') {
        return res.status(403).json({
            success: false,
            message: 'CORS error: Frontend origin is not allowed.'
        });
    }

    res.status(500).json({
        success: false,
        message: 'Something went wrong on the server.'
    });
});

// ===============================
// 404 HANDLER
// ===============================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// ===============================
// START SERVER
// ===============================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log('Allowed frontend origins:', allowedOrigins);
});
