import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '../../.env') });

/**
 * Validates that a required environment variable exists
 * @param {string} key - Environment variable name
 * @param {string} description - Human-readable description
 * @returns {string} The environment variable value
 */
function requireEnv(key, description) {
    const value = process.env[key];
    if (!value) {
        throw new Error(`Missing required environment variable: ${key} (${description})`);
    }
    return value;
}

/**
 * Gets an optional environment variable with a default value
 * @param {string} key - Environment variable name
 * @param {string} defaultValue - Default value if not set
 * @returns {string} The environment variable value or default
 */
function getEnv(key, defaultValue) {
    return process.env[key] || defaultValue;
}

// Validate and export configuration
const config = {
    // GitHub Configuration
    github: {
        token: requireEnv('GITHUB_TOKEN', 'GitHub Personal Access Token'),
    },

    // Watched Repository
    watchedRepo: {
        owner: requireEnv('WATCHED_REPO_OWNER', 'GitHub repository owner'),
        name: requireEnv('WATCHED_REPO_NAME', 'GitHub repository name'),
    },

    // Telex Configuration
    telex: {
        apiUrl: requireEnv('TELEX_API_URL', 'Telex API base URL'),
        botToken: requireEnv('TELEX_BOT_TOKEN', 'Telex bot authentication token'),
        targetChannelId: requireEnv('TELEX_TARGET_CHANNEL_ID', 'Target channel for automated updates'),
    },

    // Cron Configuration
    cron: {
        schedule: getEnv('CRON_SCHEDULE', '0 */3 * * *'),
    },

    // Application Configuration
    app: {
        env: getEnv('NODE_ENV', 'development'),
        logLevel: getEnv('LOG_LEVEL', 'info'),
        port: parseInt(getEnv('PORT', '3000'), 10),
    },
};

export default config;