import dotenv from "dotenv"

dotenv.config()


const isProduction = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';

const config = {
    // Server
    node_env: process.env.NODE_ENV || 'development',
    isProduction,
    port: parseInt(process.env.PORT || "5000", 10),
    appUrl: process.env.APP_URL || 'http://localhost:5173',

    // MOngodb
    mongo: {
        uri: process.env.MONGO_URI || 'mongodb://localhost:27017/api_monitoring',
        dbName: process.env.MONGO_DB_NAME || 'api_monitoring',
    },

    // postgreSQL
    postgres: {
        url: process.env.DATABASE_URL || process.env.PG_URI || null,
        host: process.env.PG_HOST || 'localhost',
        port: parseInt(process.env.PG_PORT || '5432', 10),
        database: process.env.PG_DATABASE || 'api_monitoring',
        user: process.env.PG_USER || 'postgres',
        password: process.env.PG_PASSWORD || 'postgres',
        ssl: process.env.PG_SSL === 'true' || process.env.PG_SSL === 'require',
    },

    // RabbitMQ
    rabbitmq: {
        url: process.env.RABBITMQ_URL || 'amqp://localhost:5672',
        queue: process.env.RABBITMQ_QUEUE || 'api_hits',
        publisherConfirms: process.env.RABBITMQ_PUBLISHER_CONFIRMS === 'true' || false, // MSGS LOST 
        retryAttempts: parseInt(process.env.RABBITMQ_RETRY_ATTEMPTS || '3', 10),
        retryDelay: parseInt(process.env.RABBITMQ_RETRY_DELAY || '1000', 10),
    },

    jwt: {
        secret: process.env.JWT_SECRET || "very_long_random_string_64_chars_minimum_please",
        expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    },

    // Rate Limit
    rateLimit: {
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
        maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000', 10), // 1000 req / 15 min per IP
    },

    cookie: {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? 'none' : 'lax',
        expiresIn: 24 * 60 * 60 * 1000
    },

    // Email & SMTP
    email: {
        smtp: {
            host: process.env.SMTP_HOST || 'smtp-relay.brevo.com',
            port: parseInt(process.env.SMTP_PORT || '587', 10),
            secure: process.env.SMTP_SECURE === 'true' || false,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        },
        from: process.env.EMAIL_FROM || 'ObserveX <observex@zohomail.in>',
        appUrl: process.env.APP_URL || 'http://localhost:5173',
    },

    // Model Context Protocol (MCP)
    mcp: {
        enabled: process.env.MCP_ENABLED === 'true',
        transport: process.env.MCP_TRANSPORT || 'streamable-http',
        publicUrl: process.env.MCP_PUBLIC_URL || '',
        authMode: process.env.MCP_AUTH_MODE || (isProduction ? 'oauth' : 'hybrid'),
        rateLimit: parseInt(process.env.MCP_RATE_LIMIT || '60', 10),
        maxDateRangeDays: parseInt(process.env.MCP_MAX_DATE_RANGE_DAYS || '90', 10),
        toolTimeoutMs: parseInt(process.env.MCP_TOOL_TIMEOUT_MS || '15000', 10),
        allowedOrigins: (process.env.MCP_ALLOWED_ORIGINS || '')
            .split(',')
            .map((origin) => origin.trim())
            .filter(Boolean),
    },
}

export default config;