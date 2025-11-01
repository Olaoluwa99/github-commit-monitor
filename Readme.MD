# GitHub Commit Monitor

A Telex AI agent that monitors GitHub repositories and provides commit information through both reactive (on-demand) and proactive (scheduled) modes.

## Features

### 1. Reactive Mode (Manual Trigger)
- Users can mention `@GitHubMonitor` in any Telex channel to check the latest commit
- Supports natural language queries like:
    - `@GitHubMonitor, check the last commit on mastra-ai/mastra`
    - `@GitHubMonitor what's new in owner/repo`
    - `@GitHubMonitor latest commit from user/project`

### 2. Proactive Mode (Automated)
- Automatically posts updates every 3 hours (configurable)
- Monitors a single pre-configured repository
- Only posts when there are new commits (prevents spam)
- Posts to a designated channel

## Technology Stack

- **Node.js** with ES Modules
- **Mastra AI** - AI agent framework for natural language processing
- **Octokit** - Official GitHub API client
- **node-cron** - Scheduled task execution
- **Telex A2A Protocol** - Channel messaging
- **Winston** - Logging
- **Express** - HTTP server for webhooks and health checks

## Project Structure

```
github-commit-monitor/
├── src/
│   ├── index.js                      # Main application entry point
│   ├── config/
│   │   └── env.js                    # Environment configuration
│   ├── services/
│   │   ├── github.service.js         # GitHub API interactions
│   │   └── telex.service.js          # Telex messaging
│   ├── agents/
│   │   ├── mastra-agent.js           # Mastra AI agent setup
│   │   └── tools/
│   │       └── checkLatestCommit.js  # Commit checking tool
│   ├── jobs/
│   │   └── commit-monitor.cron.js    # Cron job
│   ├── utils/
│   │   ├── logger.js                 # Logging utility
│   │   ├── formatters.js             # Message formatting
│   │   └── validators.js             # Input validation
│   └── storage/
│       └── commit-tracker.js         # Commit state tracking
├── tests/                            # Test files
├── logs/                             # Log files (auto-generated)
├── .env                              # Environment variables
├── .env.example                      # Example configuration
├── package.json                      # Dependencies
└── README.md                         # This file
```

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd github-commit-monitor
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and fill in your credentials:
   ```env
   GITHUB_TOKEN=your_github_token_here
   TELEX_BOT_TOKEN=your_telex_token_here
   TELEX_TARGET_CHANNEL_ID=your_channel_id
   WATCHED_REPO_OWNER=mastra-ai
   WATCHED_REPO_NAME=mastra
   ```

4. **Create logs directory**
   ```bash
   mkdir logs
   ```

## Configuration

### Required Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `GITHUB_TOKEN` | GitHub Personal Access Token | `ghp_xxxxxxxxxxxx` |
| `TELEX_BOT_TOKEN` | Telex bot authentication token | `tlx_xxxxxxxxxxxx` |
| `TELEX_API_URL` | Telex API base URL | `https://api.telex.im` |
| `TELEX_TARGET_CHANNEL_ID` | Channel for automated updates | `dev-updates` |
| `WATCHED_REPO_OWNER` | Repository owner to monitor | `mastra-ai` |
| `WATCHED_REPO_NAME` | Repository name to monitor | `mastra` |
| `CRON_SCHEDULE` | Cron expression for updates | `0 */3 * * *` |

### Optional Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `development` |
| `LOG_LEVEL` | Logging level | `info` |
| `PORT` | HTTP server port | `3000` |

## Usage

### Start the Application

**Development mode (with auto-restart):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

### API Endpoints

The application exposes several HTTP endpoints:

- **GET `/health`** - Health check endpoint
- **GET `/status`** - Detailed status including GitHub rate limits
- **POST `/webhook/telex`** - Webhook for Telex messages
- **POST `/trigger/check-commits`** - Manually trigger a commit check

### Testing the Agent

1. **Test health endpoint:**
   ```bash
   curl http://localhost:3000/health
   ```

2. **Manually trigger a commit check:**
   ```bash
   curl -X POST http://localhost:3000/trigger/check-commits
   ```

3. **Check status:**
   ```bash
   curl http://localhost:3000/status
   ```

4. **In Telex channel:**
   ```
   @GitHubMonitor check mastra-ai/mastra
   ```

## Cron Schedule Examples

The `CRON_SCHEDULE` variable uses standard cron syntax:

```
┌───────────── minute (0 - 59)
│ ┌───────────── hour (0 - 23)
│ │ ┌───────────── day of month (1 - 31)
│ │ │ ┌───────────── month (1 - 12)
│ │ │ │ ┌───────────── day of week (0 - 6) (Sunday = 0)
│ │ │ │ │
* * * * *
```

Examples:
- `0 */3 * * *` - Every 3 hours (12am, 3am, 6am, 9am, 12pm, 3pm, 6pm, 9pm)
- `0 9-17/2 * * 1-5` - Every 2 hours during business hours (9am-5pm) on weekdays
- `0 9,12,15,18 * * *` - At 9am, 12pm, 3pm, and 6pm daily
- `*/30 * * * *` - Every 30 minutes

## GitHub Token Setup

1. Go to GitHub Settings → Developer settings → Personal access tokens
2. Generate a new token (classic)
3. Required scopes:
    - `public_repo` (for public repositories)
    - `repo` (for private repositories, if needed)
4. Copy the token and add it to your `.env` file

## Telex Integration

### Setting up the Bot

1. Create a bot account on Telex
2. Get the bot authentication token
3. Add the bot to your desired channel
4. Configure the webhook URL to point to your server: `http://your-server:3000/webhook/telex`

### Message Format

The bot sends formatted messages with:
- Emoji indicator (🤖 for automated, ✅ for manual)
- Repository name
- Commit SHA (short form)
- Author name
- Relative timestamp
- Commit message (truncated if long)
- Direct link to the commit

## Logging

Logs are written to:
- **Console** - All log levels (in development)
- **logs/combined.log** - All log messages
- **logs/error.log** - Error messages only

Log levels: `error`, `warn`, `info`, `debug`

## Error Handling

The application handles various error scenarios:
- Repository not found (404)
- Access denied (403)
- Rate limits exceeded (429)
- Network failures
- Invalid repository names

## Rate Limiting

- GitHub API allows 5,000 requests/hour (authenticated)
- The application checks rate limits on startup
- Logs warnings when rate limit drops below 100
- With 3-hour cron + occasional manual requests, well within limits

## Storage

The application stores the last posted commit SHA in:
- `src/storage/last-commits.json` (auto-created)

This prevents duplicate posts when the cron runs but no new commits exist.

## Development

### Running Tests

```bash
npm test
```

### Linting

```bash
npm run lint
npm run lint:fix
```

### Project Commands

```bash
npm start          # Start production
npm run dev        # Start with nodemon
npm test           # Run tests
npm run test:watch # Run tests in watch mode
npm run lint       # Check code style
```

## Deployment

### Deployment Checklist

1. Set `NODE_ENV=production` in your environment
2. Configure all required environment variables
3. Ensure logs directory exists and is writable
4. Set up process manager (PM2, systemd, etc.)
5. Configure reverse proxy if needed (nginx, Apache)
6. Set up webhook URL in Telex settings

### Using PM2

```bash
npm install -g pm2
pm2 start src/index.js --name github-monitor
pm2 save
pm2 startup
```

### Docker (Optional)

Create a `Dockerfile`:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

Build and run:
```bash
docker build -t github-commit-monitor .
docker run -d --env-file .env -p 3000:3000 github-commit-monitor
```

## Troubleshooting

### Bot not responding to mentions
- Check Telex webhook is configured correctly
- Verify bot has permission to read/write in the channel
- Check logs for authentication errors

### Cron not posting updates
- Verify cron schedule format
- Check if commits exist in the repository
- Ensure channel ID is correct
- Review logs for errors

### GitHub rate limit issues
- Verify GitHub token is valid
- Check rate limit status: `curl http://localhost:3000/status`
- Consider reducing cron frequency

### Messages not formatting correctly
- Ensure Telex supports markdown
- Check message formatting in logs
- Verify special characters are escaped

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - See LICENSE file for details

## Support

For issues and questions:
- Check the logs in `logs/` directory
- Review configuration in `.env`
- Open an issue on GitHub
- Check Telex API documentation

## Roadmap

Potential future enhancements:
- Support multiple repositories
- Different schedules per repository
- Digest mode (multiple commits in one message)
- Commit filtering (by author, files, keywords)
- Integration with other VCS (GitLab, Bitbucket)
- Web dashboard for configuration
- Slack/Discord adapters