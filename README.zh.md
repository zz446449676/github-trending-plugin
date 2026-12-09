# github-trending-plugin

一个 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 插件：用极短的时间阅读和过滤 GitHub 热榜——日榜、周榜、月榜前 10（可调）仓库，两个对话工具 + 右侧栏面板 + 一键 AI 中文解读，免去挨个点击仓库逐个查看的耗时。

[English](#github-trending-plugin) | 中文

## 功能

| 部分 | 位置 | 说明 |
| --- | --- | --- |
| `github_trending` 工具 | 对话 | 抓取日/周/月榜：排名、名称、链接、简介、语言、总星标、周期星标增量 |
| `github_repo_digest` 工具 | 对话 | 聚合仓库元数据与 README 摘录，供模型撰写简短解读 |
| 热榜面板 | 右侧栏 → Guide 页 → "GitHub 热榜" | 直接浏览榜单，日/周/月切换，解读状态与榜单独立绑定 |
| AI 解读 | 面板 "AI 一键解读" 按钮 | 一键为榜单内每个仓库生成中文解读：**亮点**（为何值得关注）、一句话**简介**、**功能**、**场景**、**上手**（最短上手方式）、**注意**（材料明确提及的风险）；按仓库缓存 24 小时 |

## 安装

在 DeepSeek Harness 中：**插件 → 添加插件** → 输入 `github-trending-plugin`（或锁定版本 `github-trending-plugin@1.1.0`）。

AI 解读使用 **设置 → 默认模型** 的模型路由。榜单数据每天（本地日历日）首次打开时抓取一次，持久化在 `~/.dsh/plugin-data/github-trending/`，重启应用当天不重复抓取。GitHub API 配额仅在读取 README 时需要（限流时 AI 解读自动降级为榜单数据口径）。

## 数据来源

GitHub 没有官方的 trending API。本插件优先解析 github.com/trending 页面（与官方完全一致，含周期星标增量），失败时降级到 GitHub 搜索 API（`created:>日期` 按星标排序，近似口径）。每次结果的 `source` 字段标注实际来源。

## 配置

```yaml
- override:
    id: github-trending
    config:
      source: web         # web（默认，官方热榜口径）| api（搜索 API 口径）
      limit: 10           # 默认抓取条数 1–25
      token: ""           # 可选：GitHub Personal Access Token
      persistCache: true  # 榜单缓存是否持久化
```

## License

[MIT](./LICENSE)
