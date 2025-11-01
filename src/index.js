import express from 'express';
import config from './config/env.js';
import logger from './utils/logger.js';
import { githubMonitorAgent, handleTelexMessage } from './agents/mastra-agent.js';
import { startCommitMonitorCron, runCommitCheckNow } from './jobs/commit-monitor.cron.js';
import { testConnection as testTelexConnection } from './services/telex.service.js';
import { getRateLimit } from './services/github.service.js';

// Create Express app for health checks and webhooks
const app = express();
app.use(express.json());

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        service: 'github-commit-monitor',
        timestamp: new Date().toISOString(),
    });
});

/**
 * Webhook endpoint for receiving messages from Telex
 * This is where Telex will POST messages when users interact with the bot
 */
app.post('/webhook/telex', async (req, res) => {
    try {
        const message = req.body;

        logger.info('Received webhook from Telex');

        // Respond immediately to prevent timeout
        res.status(200).json({ received: true });

        // Process the message asynchronously
        await handleTelexMessage(githubMonitorAgent, message);
    } catch (error) {
        logger.error('Error handling Telex webhook:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Manual trigger endpoint for testing the cron job immediately
 */
app.post('/trigger/check-commits', async (req, res) => {
    try {
        logger.info('Manual commit check triggered via API');

        // Run the check asynchronously
        runCommitCheckNow().catch(error => {
            logger.error('Error in manual commit check:', error);
        });

        res.json({
            success: true,
            message: 'Commit check triggered',
        });
    } catch (error) {
        logger.error('Error triggering commit check:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

/**
 * Status endpoint showing system information
 */
app.get('/status', async (req, res) => {
    try {
        const rateLimit = await getRateLimit();

        res.json({
            status: 'operational',
            agent: {
                name: 'GitHubMonitor',
                configured: true,
            },
            github: {
                connected: true,
                rateLimit: {
                    remaining: rateLimit.remaining,
                    limit: rateLimit.limit,
                    resetAt: rateLimit.reset,
                },
            },
            watchedRepository: {
                owner: config.watchedRepo.owner,
                name: config.watchedRepo.name,
            },
            cron: {
                schedule: config.cron.schedule,
                running: true,
            },
        });
    } catch (error) {
        logger.error('Error fetching status:', error);
        res.status(500).json({
            status: 'error',
            error: error.message,
        });
    }
});

/**
 * Initialize and start the application
 */
async function initialize() {
    try {
        logger.info('Starting GitHub Commit Monitor...');
        logger.info(`Environment: ${config.app.env}`);

        // Test Telex connection
        logger.info('Testing Telex API connection...');
        const telexConnected = await testTelexConnection();
        if (!telexConnected) {
            logger.warn('Telex connection test failed, but continuing startup...');
        }

        // Check GitHub rate limit
        logger.info('Checking GitHub API rate limit...');
        const rateLimit = await getRateLimit();
        logger.info(`GitHub API: ${rateLimit.remaining}/${rateLimit.limit} requests remaining`);

        if (rateLimit.remaining < 100) {
            logger.warn('GitHub API rate limit is low!');
        }

        // Start the cron job
        logger.info('Starting automated commit monitor...');
        const cronTask = startCommitMonitorCron();

        // Start the Express server
        const server = app.listen(config.app.port, () => {
            logger.info(`Server listening on port ${config.app.port}`);
            logger.info('GitHub Commit Monitor is now running!');
            logger.info(`Monitoring repository: ${config.watchedRepo.owner}/${config.watchedRepo.name}`);
            logger.info(`Cron schedule: ${config.cron.schedule}`);
        });

        // Graceful shutdown handling
        const shutdown = async (signal) => {
            logger.info(`${signal} received. Starting graceful shutdown...`);

            // Stop accepting new requests
            server.close(() => {
                logger.info('HTTP server closed');
            });

            // Stop the cron job
            if (cronTask) {
                cronTask.stop();
                logger.info('Cron job stopped');
            }

            // Give ongoing requests time to complete
            setTimeout(() => {
                logger.info('Graceful shutdown complete');
                process.exit(0);
            }, 5000);
        };

        // Handle shutdown signals
        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));

        // Handle uncaught errors
        process.on('uncaughtException', (error) => {
            logger.error('Uncaught exception:', error);
            shutdown('UNCAUGHT_EXCEPTION');
        });

        process.on('unhandledRejection', (reason, promise) => {
            logger.error('Unhandled rejection at:', promise, 'reason:', reason);
        });

    } catch (error) {
        logger.error('Failed to initialize application:', error);
        process.exit(1);
    }
}

// Start the application
initialize();