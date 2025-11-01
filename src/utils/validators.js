/**
 * Validates a GitHub repository owner name
 * @param {string} owner - Repository owner
 * @returns {boolean} True if valid
 */
export function isValidGitHubOwner(owner) {
    if (!owner || typeof owner !== 'string') {
        return false;
    }

    // GitHub username rules: alphanumeric and hyphens, cannot start/end with hyphen
    const ownerRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?$/;
    return ownerRegex.test(owner) && owner.length <= 39;
}

/**
 * Validates a GitHub repository name
 * @param {string} repo - Repository name
 * @returns {boolean} True if valid
 */
export function isValidGitHubRepo(repo) {
    if (!repo || typeof repo !== 'string') {
        return false;
    }

    // GitHub repo names: alphanumeric, hyphens, underscores, periods
    const repoRegex = /^[a-zA-Z0-9._-]+$/;
    return repoRegex.test(repo) && repo.length <= 100;
}

/**
 * Validates both owner and repo in one call
 * @param {string} owner - Repository owner
 * @param {string} repo - Repository name
 * @returns {{valid: boolean, error?: string}} Validation result
 */
export function validateRepository(owner, repo) {
    if (!isValidGitHubOwner(owner)) {
        return {
            valid: false,
            error: 'Invalid repository owner. Must be alphanumeric with hyphens, max 39 characters.',
        };
    }

    if (!isValidGitHubRepo(repo)) {
        return {
            valid: false,
            error: 'Invalid repository name. Must contain only alphanumeric characters, hyphens, underscores, or periods.',
        };
    }

    return { valid: true };
}

/**
 * Sanitizes a string by removing potentially harmful characters
 * @param {string} input - Input string
 * @returns {string} Sanitized string
 */
export function sanitizeInput(input) {
    if (!input || typeof input !== 'string') {
        return '';
    }

    // Remove any characters that could be used for injection
    return input.trim().replace(/[<>\"'`]/g, '');
}