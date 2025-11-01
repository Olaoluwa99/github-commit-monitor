import { Agent } from '@mastra/core';
import { checkLatestCommitTool } from './tools/checkLatestCommit.js';
import { postMessage } from '../services/telex.service.js';
import logger from '../utils/logger.js';

/**
 * Creates and configures the Mastra AI agent
 * @returns {Agent} Configured Mastra agent
 */
export function createGitHubMonitorAgent() {
    const agent = new Agent({
        name: 'GitHubMonitor',
        description: 'A helpful assistant that monitors GitHub repositories and provides commit information when asked.',

        // Register the tools available to this agent
        tools: [checkLatestCommitTool],

        // System instructions for the AI
        instructions: `You are GitHubMonitor, a helpful bot that provides information about GitHub commits.

When users ask you to check a repository, extract the owner and repository name from their message.

Common patterns to recognize:
- "check mastra-ai/mastra" → owner: "mastra-ai", repo: "mastra"
- "latest commit on owner/repo" → owner: "owner", repo: "repo"
- "what's new in user/project" → owner: "user", repo: "project"

Always use the checkLatestCommit tool when users ask about commits, updates, or repository activity.

Be friendly and concise in your responses. If you successfully fetch commit information, the tool will return a formatted message that you should pass along to the user.`,

        // Model configuration (adjust based on Mastra's available models)
        model: {
            provider: 'openai',
            name: 'gpt-4',
            temperature: 0.7,
        },
    });

    logger.info('GitHubMonitor agent created and configured');
    return agent;
}

/**
 * Processes a user message and generates a response
 * @param {Agent} agent - The Mastra agent instance
 * @param {string} message - User's message
 * @param {Object} context - Additional context (channel ID, message ID, etc.)
 * @returns {Promise<string>} Agent's response
 */
export async function processMessage(agent, message, context = {}) {
    try {
        logger.info(`Processing message: "${message.substring(0, 50)}..."`);

        // Run the agent with the user's message
        const response = await agent.run({
            message,
            context,
        });

        logger.info('Agent response generated successfully');
        return response.text || response.message;
    } catch (error) {
        logger.error('Error processing message with agent:', error);
        throw error;
    }
}

/**
 * Handles incoming messages from Telex and responds appropriately
 * @param {Agent} agent - The Mastra agent instance
 * @param {Object} telexMessage - Message object from Telex
 * @returns {Promise<void>}
 */
export async function handleTelexMessage(agent, telexMessage) {
    const { channel_id, message_id, content, author } = telexMessage;

    try {
        logger.info(`Handling Telex message from ${author.username} in channel ${channel_id}`);

        // Check if the bot is mentioned
        const isMentioned = content.includes('@GitHubMonitor') || content.includes('@githubmonitor');

        if (!isMentioned) {
            logger.debug('Bot not mentioned, ignoring message');
            return;
        }

        // Remove the mention from the message
        const cleanedMessage = content
            .replace(/@GitHubMonitor/gi, '')
            .replace(/@githubmonitor/gi, '')
            .trim();

        // Process the message with the agent
        const response = await processMessage(agent, cleanedMessage, {
            channelId: channel_id,
            messageId: message_id,
            author: author.username,
        });

        // Post the response back to Telex
        await postMessage(channel_id, response);

        logger.info('Successfully responded to Telex message');
    } catch (error) {
        logger.error('Error handling Telex message:', error);

        // Try to post an error message to the channel
        try {
            await postMessage(
                channel_id,
                '❌ Sorry, I encountered an error processing your request. Please try again later.'
            );
        } catch (postError) {
            logger.error('Failed to post error message to channel:', postError);
        }
    }
}

// Create and export a singleton agent instance
export const githubMonitorAgent = createGitHubMonitorAgent();