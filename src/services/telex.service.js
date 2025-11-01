import axios from 'axios';
import config from '../config/env.js';
import logger from '../utils/logger.js';

/**
 * Creates an axios instance configured for Telex API
 */
const telexClient = axios.create({
    baseURL: config.telex.apiUrl,
    headers: {
        'Authorization': `Bearer ${config.telex.botToken}`,
        'Content-Type': 'application/json',
    },
    timeout: 10000, // 10 second timeout
});

/**
 * Posts a message to a Telex channel using A2A protocol
 * @param {string} channelId - Target channel ID
 * @param {string} message - Message content (supports markdown)
 * @returns {Promise<Object>} Response from Telex API
 */
export async function postMessage(channelId, message) {
    try {
        logger.info(`Posting message to Telex channel: ${channelId}`);

        const response = await telexClient.post('/a2a/messages', {
            channel_id: channelId,
            content: message,
            message_type: 'text',
        });

        logger.info(`Successfully posted message to channel ${channelId}`);
        return response.data;
    } catch (error) {
        logger.error(`Error posting to Telex channel ${channelId}:`, error.message);

        if (error.response) {
            logger.error(`Telex API error response:`, {
                status: error.response.status,
                data: error.response.data,
            });
        }

        throw error;
    }
}

/**
 * Posts a message to the default configured channel
 * @param {string} message - Message content
 * @returns {Promise<Object>} Response from Telex API
 */
export async function postToDefaultChannel(message) {
    return postMessage(config.telex.targetChannelId, message);
}

/**
 * Replies to a specific message in a channel
 * @param {string} channelId - Target channel ID
 * @param {string} messageId - ID of message to reply to
 * @param {string} message - Reply content
 * @returns {Promise<Object>} Response from Telex API
 */
export async function replyToMessage(channelId, messageId, message) {
    try {
        logger.info(`Replying to message ${messageId} in channel ${channelId}`);

        const response = await telexClient.post('/a2a/messages', {
            channel_id: channelId,
            content: message,
            message_type: 'text',
            reply_to: messageId,
        });

        logger.info(`Successfully replied to message ${messageId}`);
        return response.data;
    } catch (error) {
        logger.error(`Error replying to message ${messageId}:`, error.message);
        throw error;
    }
}

/**
 * Tests the connection to Telex API
 * @returns {Promise<boolean>} True if connection successful
 */
export async function testConnection() {
    try {
        logger.info('Testing Telex API connection...');

        // Attempt to get bot info or validate token
        const response = await telexClient.get('/a2a/bot/info');

        logger.info('Telex API connection successful');
        return true;
    } catch (error) {
        logger.error('Telex API connection failed:', error.message);
        return false;
    }
}

/**
 * Handles errors from Telex API calls
 * @param {Error} error - Error object
 * @returns {string} User-friendly error message
 */
export function handleTelexError(error) {
    if (error.response) {
        const status = error.response.status;

        if (status === 401) {
            return 'Authentication failed. Please check Telex bot token.';
        } else if (status === 403) {
            return 'Permission denied. Bot may not have access to the channel.';
        } else if (status === 404) {
            return 'Channel not found. Please check the channel ID.';
        } else if (status === 429) {
            return 'Rate limit exceeded. Please try again later.';
        }
    }

    return `Failed to post message: ${error.message}`;
}