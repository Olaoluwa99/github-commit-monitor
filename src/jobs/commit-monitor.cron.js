import cron from 'node-cron';
import config from '../config/env.js';
import { getLatestCommit } from '../services/github.service.js';
import { postToDefaultChannel } from '../services/telex.service.js';
import { getLastCommit, setLastCommit, isCommitPosted } from '../storage/commit-tracker.js';
import { formatCommitMessage, formatErrorMessage } from '../utils/formatters.js';
import logger from '../utils/logger.js';

/**
 * The main cron job function that checks for new commits
 * @returns {Promise<void>}
 */
async function checkForNewCommits() {
    const { owner, name: repo } = config.watchedRepo;

    logger.info(`[CRON] Starting automated commit check for ${owner}/${repo}`);

    try {
        // Fetch the latest commit
        const commit = await getLatestCommit(owner, repo);
        const commitSha = commit.sha;

        // Check if we've already posted this commit
        const alreadyPosted = await isCommitPosted(owner, repo, commitSha);

        if (alreadyPosted) {
            logger.info(`[CRON] No new commits since last check (${commitSha.substring(0, 7)})`);
            return;
        }

        // Format and post the message
        const message = formatCommitMessage(commit, owner, repo, true);
        await postToDefaultChannel(message);

        // Store this commit as the last posted one
        await setLastCommit(owner, repo, commitSha);

        logger.info(`[CRON] Successfully posted new commit: ${commitSha.substring(0, 7)}`);
    } catch (error) {
        logger.error('[CRON] Error during automated commit check:', error);

        // Optionally post an error notification to the channel
        try {
            const errorMessage = `🚨 **Automated Monitor Alert**\n\n${formatErrorMessage(error, owner, repo)}`;
            await postToDefaultChannel(errorMessage);
        } catch (postError) {
            logger.error('[CRON] Failed to post error notification:', postError);
        }
    }
}

/**
 * Initializes and starts the cron job
 * @returns {Object} Cron task object
 */
export function startCommitMonitorCron() {
    const schedule = config.cron.schedule;

    logger.info(`Initializing commit monitor cron job with schedule: ${schedule}`);

    // Validate cron expression
    if (!cron.validate(schedule)) {
        throw new Error(`Invalid cron schedule: ${schedule}`);
    }

    // Create the cron task
    const task = cron.schedule(schedule, async () => {
        await checkForNewCommits();
    }, {
        scheduled: true,
        timezone: 'UTC',
    });

    logger.info('Commit monitor cron job started successfully');

    return task;
}

/**
 * Stops the cron job
 * @param {Object} task - Cron task object
 */
export function stopCommitMonitorCron(task) {
    if (task) {
        task.stop();
        logger.info('Commit monitor cron job stopped');
    }
}

/**
 * Runs the commit check immediately (for testing)
 * @returns {Promise<void>}
 */
export async function runCommitCheckNow() {
    logger.info('Running commit check immediately (manual trigger)');
    await checkForNewCommits();
}