import { promises as fs } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const STORAGE_FILE = join(__dirname, 'last-commits.json');

/**
 * Reads the stored commit tracking data
 * @returns {Promise<Object>} Stored commit data
 */
async function readStorage() {
    try {
        const data = await fs.readFile(STORAGE_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') {
            // File doesn't exist yet, return empty object
            return {};
        }
        logger.error('Error reading commit storage:', error);
        return {};
    }
}

/**
 * Writes commit tracking data to storage
 * @param {Object} data - Data to store
 * @returns {Promise<void>}
 */
async function writeStorage(data) {
    try {
        await fs.writeFile(STORAGE_FILE, JSON.stringify(data, null, 2), 'utf8');
    } catch (error) {
        logger.error('Error writing commit storage:', error);
        throw error;
    }
}

/**
 * Gets the last posted commit SHA for a repository
 * @param {string} owner - Repository owner
 * @param {string} repo - Repository name
 * @returns {Promise<string|null>} Last commit SHA or null
 */
export async function getLastCommit(owner, repo) {
    const storage = await readStorage();
    const key = `${owner}/${repo}`;
    return storage[key] || null;
}

/**
 * Sets the last posted commit SHA for a repository
 * @param {string} owner - Repository owner
 * @param {string} repo - Repository name
 * @param {string} sha - Commit SHA
 * @returns {Promise<void>}
 */
export async function setLastCommit(owner, repo, sha) {
    const storage = await readStorage();
    const key = `${owner}/${repo}`;
    storage[key] = sha;
    await writeStorage(storage);
    logger.info(`Stored last commit for ${key}: ${sha.substring(0, 7)}`);
}

/**
 * Checks if a commit has already been posted
 * @param {string} owner - Repository owner
 * @param {string} repo - Repository name
 * @param {string} sha - Commit SHA to check
 * @returns {Promise<boolean>} True if already posted
 */
export async function isCommitPosted(owner, repo, sha) {
    const lastSha = await getLastCommit(owner, repo);
    return lastSha === sha;
}

/**
 * Clears all stored commit data (useful for testing)
 * @returns {Promise<void>}
 */
export async function clearStorage() {
    await writeStorage({});
    logger.info('Cleared commit storage');
}