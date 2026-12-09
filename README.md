# github-trending-plugin

English | [中文](#中文)

A [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) plugin for reading GitHub trending fast: daily, weekly, and monthly top repositories with two agent tools, a right-sidebar panel, and one-click AI digests in Chinese — so you can scan and filter excellent repositories in minutes instead of clicking through each one.

## Features

| Part | Where | What it does |
| --- | --- | --- |
| `github_trending` tool | Chat | Fetches the trending list for a period with rank, name, URL, description, language, stars, and the period's star growth |
| `github_repo_digest` tool | Chat | Gathers repository metadata plus a README excerpt so the agent can write concise summaries |
| Trending panel | Right sidebar → Guide → "GitHub trending" | Browse the list directly; per-period tabs; AI digest status bound to each tab |
| AI digest | Panel button "AI digest" | One click generates a Chinese digest per repository: highlights, one-line summary, features, use cases, getting-started, and caveats — cached per repository for 24 hours |

## Install

In DeepSeek Harness: **Plugins → Add plugin** → enter `github-trending-plugin` (or a pinned `github-trending-plugin@1.1.0`).

The AI digest uses your default model route (**Settings → Models**). Trending data is fetched at most once per local calendar day and persisted under `~/.dsh/plugin-data/github-trending/`, so restarts reuse the day's data. GitHub API quota is only needed for README reads (AI digests fall back to list data when rate-limited).

## Data source

GitHub has no official trending API. This plugin parses github.com/trending first (the exact official list, with per-period star deltas) and falls back to the GitHub Search API (`created:>date` sorted by stars, an approximation). The `source` field on every result records which path served it.

## License

[MIT](./LICENSE)
