import { getLatestCommit } from '../../services/github.service.js';
import { validateRepository } from '../../utils/validators.js';
import { formatCommitMessage, formatErrorMessage, formatValidationError } from '../../utils/formatters.js';
import logger from '../../utils/logger.js';

/**
 * Tool definition for checking the latest commit
 * This is used by Mastra AI to understand how to call this function
 */
export const checkLatestCommitTool = {
    name: 'checkLatestCommit',
    description: 'Fetches the latest commit from a specified GitHub repository. Use this when a user asks about the latest commit, recent changes, or wants to check a repository.',

    // Input schema for Mastra AI
    schema: {
        type: 'object',
        properties: {
            owner: {
                type: 'string',
                description: 'The GitHub username or organization that owns the repository (e.g., "mastra-ai")',
            },
            repo: {
                type: 'string',
                description: 'The name of the GitHub repository (e.g., "mastra")',
            },
            branch: {
                type: 'string',
                description: 'Optional: The branch name to check. If not provided, uses the default branch.',
                optional: true,
            },
        },
        required: ['owner', 'repo'],
    },

    // The actual function that gets executed
    execute: async ({ owner, repo, branch = null }) => {
        logger.info(`Tool executed: checkLatestCommit for ${owner}/${repo}`);

        try {
            // Validate repository name format
            const validation = validateRepository(owner, repo);
            if (!validation.valid) {
                logger.warn(`Validation failed for ${owner}/${repo}: ${validation.error}`);
                return {
                    success: false,
                    message: formatValidationError(validation.error),
                };
            }

            // Fetch the latest commit
            const commit = await getLatestCommit(owner, repo, branch);

            // Format the response
            const message = formatCommitMessage(commit, owner, repo, false);

            return {
                success: true,
                message,
                data: {
                    sha: commit.sha,
                    author: commit.commit.author.name,
                    date: commit.commit.author.date,
                    commitMessage: commit.commit.message,
                    url: commit.html_url,
                },
            };
        } catch (error) {
            logger.error(`Error in checkLatestCommit tool:`, error);

            return {
                success: false,
                message: formatErrorMessage(error, owner, repo),
                error: error.message,
            };
        }
    },
};

/**
 * Standalone function that can be called directly (not through Mastra)
 * @param {string} owner - Repository owner
 * @param {string} repo - Repository name
 * @param {string} branch - Optional branch name
 * @returns {Promise<Object>} Execution result
 */
export async function executeCheckLatestCommit(owner, repo, branch = null) {
    return checkLatestCommitTool.execute({ owner, repo, branch });
}