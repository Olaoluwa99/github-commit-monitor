import { Octokit } from '@octokit/rest';
import config from '../config/env.js';
import logger from '../utils/logger.js';

// Initialize Octokit with authentication
const octokit = new Octokit({
    auth: config.github.token,
    userAgent: 'github-commit-monitor v1.0.0',
    timeZone: 'UTC',
});

/**
 * Fetches the latest commit from a GitHub repository
 * @param {string} owner - Repository owner
 * @param {string} repo - Repository name
 * @param {string} branch - Branch name (default: repository's default branch)
 * @returns {Promise<Object>} Latest commit data
 */
export async function getLatestCommit(owner, repo, branch = null) {
    try {
        logger.info(`Fetching latest commit from ${owner}/${repo}${branch ? ` (branch: ${branch})` : ''}`);

        const params = {
            owner,
            repo,
            per_page: 1,
        };

        if (branch) {
            params.sha = branch;
        }

        const response = await octokit.repos.listCommits(params);

        if (response.data.length === 0) {
            throw new Error('No commits found in repository');
        }

        const commit = response.data[0];
        logger.info(`Successfully fetched commit ${commit.sha.substring(0, 7)} from ${owner}/${repo}`);

        return commit;
    } catch (error) {
        logger.error(`Error fetching commit from ${owner}/${repo}:`, error.message);
        throw error;
    }
}

/**
 * Checks GitHub API rate limit status
 * @returns {Promise<Object>} Rate limit information
 */
export async function getRateLimit() {
    try {
        const response = await octokit.rateLimit.get();
        const { limit, remaining, reset } = response.data.rate;

        const resetDate = new Date(reset * 1000);

        logger.debug(`GitHub API Rate Limit: ${remaining}/${limit} (resets at ${resetDate.toISOString()})`);

        return {
            limit,
            remaining,
            reset: resetDate,
            percentage: (remaining / limit) * 100,
        };
    } catch (error) {
        logger.error('Error fetching rate limit:', error.message);
        throw error;
    }
}

/**
 * Validates repository access
 * @param {string} owner - Repository owner
 * @param {string} repo - Repository name
 * @returns {Promise<boolean>} True if repository is accessible
 */
export async function validateRepositoryAccess(owner, repo) {
    try {
        await octokit.repos.get({ owner, repo });
        return true;
    } catch (error) {
        if (error.status === 404) {
            logger.warn(`Repository ${owner}/${repo} not found`);
            return false;
        } else if (error.status === 403) {
            logger.warn(`Access denied to ${owner}/${repo}`);
            return false;
        }
        throw error;
    }
}

/**
 * Gets repository information
 * @param {string} owner - Repository owner
 * @param {string} repo - Repository name
 * @returns {Promise<Object>} Repository information
 */
export async function getRepositoryInfo(owner, repo) {
    try {
        const response = await octokit.repos.get({ owner, repo });
        return {
            name: response.data.name,
            fullName: response.data.full_name,
            description: response.data.description,
            defaultBranch: response.data.default_branch,
            isPrivate: response.data.private,
            stars: response.data.stargazers_count,
            forks: response.data.forks_count,
        };
    } catch (error) {
        logger.error(`Error fetching repository info for ${owner}/${repo}:`, error.message);
        throw error;
    }
}