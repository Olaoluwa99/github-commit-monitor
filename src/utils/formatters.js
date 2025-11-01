/**
 * Formats a commit object into a user-friendly message
 * @param {Object} commit - Commit data from GitHub API
 * @param {string} repoOwner - Repository owner
 * @param {string} repoName - Repository name
 * @param {boolean} isAutomated - Whether this is from the automated cron job
 * @returns {string} Formatted message
 */
export function formatCommitMessage(commit, repoOwner, repoName, isAutomated = false) {
    const { sha, commit: commitData, html_url, author } = commit;

    const message = commitData.message.split('\n')[0]; // First line only
    const truncatedMessage = message.length > 100
        ? `${message.substring(0, 97)}...`
        : message;

    const authorName = author?.login || commitData.author.name || 'Unknown';
    const commitDate = new Date(commitData.author.date);
    const shortSha = sha.substring(0, 7);

    const prefix = isAutomated
        ? '🤖 **Automated Update**'
        : '✅ **Latest Commit**';

    return `${prefix}

**Repository:** \`${repoOwner}/${repoName}\`
**Commit:** ${shortSha}
**Author:** ${authorName}
**Date:** ${formatDate(commitDate)}
**Message:** ${truncatedMessage}

🔗 [View Commit](${html_url})`;
}

/**
 * Formats a date into a readable string
 * @param {Date} date - Date object
 * @returns {string} Formatted date string
 */
export function formatDate(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) {
        return 'just now';
    } else if (diffMins < 60) {
        return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    } else if (diffHours < 24) {
        return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else if (diffDays < 7) {
        return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else {
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    }
}

/**
 * Formats an error message for user consumption
 * @param {Error} error - Error object
 * @param {string} repoOwner - Repository owner
 * @param {string} repoName - Repository name
 * @returns {string} Formatted error message
 */
export function formatErrorMessage(error, repoOwner, repoName) {
    let userMessage = '❌ **Error**\n\n';

    if (error.status === 404) {
        userMessage += `Repository \`${repoOwner}/${repoName}\` not found. Please check the repository name and ensure it's public or you have access.`;
    } else if (error.status === 403) {
        userMessage += `Access denied to \`${repoOwner}/${repoName}\`. This repository may be private or rate limits have been exceeded.`;
    } else if (error.status === 401) {
        userMessage += `Authentication failed. Please check the GitHub token configuration.`;
    } else {
        userMessage += `Failed to fetch commit from \`${repoOwner}/${repoName}\`.\nError: ${error.message}`;
    }

    return userMessage;
}

/**
 * Formats a validation error message
 * @param {string} error - Error message
 * @returns {string} Formatted validation error
 */
export function formatValidationError(error) {
    return `❌ **Validation Error**\n\n${error}\n\nExample: \`@GitHubMonitor check mastra-ai/mastra\``;
}