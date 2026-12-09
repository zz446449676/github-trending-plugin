/**
 * GitHub trending digest — Client half.
 *
 * Registers a right-Sidebar tab type (page kind `github-trending`) with a guide
 * entry, and renders the trending panel: period tabs, the top repositories with
 * stars and period growth, and a manual refresh. Data comes from the Host
 * route this bundle registers at /api/plugins/github-trending/list.
 *
 * Style: the host's --dsw-alias-* theme tokens only, component-local <style>
 * so unmounting removes it. No primitives import; controls are hand-rolled
 * buttons with the host's token vocabulary.
 */

window.__ModuleLoader__.load({
  id: '@local/github-trending',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback, useRef } = React

    const NS = 'githubTrending'
    const PANEL_ID = '@local/github-trending/panel'
    const TAB_KIND = 'github-trending'
    const ROUTE = '/api/plugins/github-trending/list'
    const ROUTE_AI = '/api/plugins/github-trending/ai-digest'

    /** Simplified Chinese dictionary; the key set every other locale must match. */
    const zh = {
      'tab.title': 'GitHub 热榜',
      'guide.title': 'GitHub 热榜',
      'guide.description': '按日/周/月查看热门仓库与星标变化，可随时刷新',
      'panel.daily': '日榜',
      'panel.weekly': '周榜',
      'panel.monthly': '月榜',
      'panel.loading': '正在加载热榜仓库…',
      'panel.loadFailed': '热榜数据加载失败',
      'panel.retry': '重试',
      'panel.empty': '该周期暂无仓库数据。',
      'panel.stars': '{count} 星标',
      'panel.periodStars.daily': '今日 +{count}',
      'panel.periodStars.weekly': '本周 +{count}',
      'panel.periodStars.monthly': '本月 +{count}',
      'panel.noDescription': '暂无简介',
      'panel.openOnGithub': '在 GitHub 打开',
      'panel.updated': '更新于 {time}',
      'panel.source.api': '来自 GitHub API',
      'panel.source.web': '来自热榜网页',
      'panel.source.cache': '今日缓存',
      'panel.viewInChat': '提示：在对话中让 Agent 用中文深入解读任意仓库。',
      'panel.aiButton': 'AI 一键解读',
      'panel.aiButtonBusy': '解读中…',
      'panel.aiDone': '解读完成',
      'panel.aiLoading': 'AI 解读生成中，首次约需 30–90 秒，请稍候…',
      'panel.aiFailed': 'AI 解读失败',
      'panel.aiSummaryLabel': '解读',
      'panel.highlights': '亮点',
      'panel.features': '功能',
      'panel.useCases': '场景',
      'panel.getStarted': '上手',
      'panel.caveats': '注意',
      'panel.aiUnavailable': '该仓库暂无解读',
    }

    /** English dictionary, same key set. */
    const en = {
      'tab.title': 'GitHub trending',
      'guide.title': 'GitHub trending',
      'guide.description': 'Top repositories by period with star growth, refreshed on demand',
      'panel.daily': 'Daily',
      'panel.weekly': 'Weekly',
      'panel.monthly': 'Monthly',
      'panel.loading': 'Loading trending repositories…',
      'panel.loadFailed': 'Failed to load trending data',
      'panel.retry': 'Retry',
      'panel.empty': 'No repositories returned for this period.',
      'panel.stars': '{count} stars',
      'panel.periodStars.daily': '+{count} today',
      'panel.periodStars.weekly': '+{count} this week',
      'panel.periodStars.monthly': '+{count} this month',
      'panel.noDescription': 'No description',
      'panel.openOnGithub': 'Open on GitHub',
      'panel.updated': 'Updated {time}',
      'panel.source.api': 'via GitHub API',
      'panel.source.web': 'via trending page',
      'panel.source.cache': "today's cache",
      'panel.viewInChat': 'Tip: ask the agent in chat for a Chinese summary of any repository.',
      'panel.aiButton': 'AI digest',
      'panel.aiButtonBusy': 'Digesting…',
      'panel.aiDone': 'Digest done',
      'panel.aiLoading': 'Generating AI digests; the first run takes 30–90 seconds…',
      'panel.aiFailed': 'AI digest failed',
      'panel.aiSummaryLabel': 'Digest',
      'panel.highlights': 'Highlights',
      'panel.features': 'Features',
      'panel.useCases': 'Use cases',
      'panel.getStarted': 'Get started',
      'panel.caveats': 'Caveats',
      'panel.aiUnavailable': 'No digest for this repository',
    }

    const DICTIONARIES = { zh, en }

    /** Guide-entry glyph; passes primitive IconProps through to the svg. */
    function TrendingIcon(props) {
      return h('svg', {
        'aria-hidden': true,
        viewBox: '0 0 16 16',
        ...props,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      },
      h('path', { d: 'M2.5 11.5 L6.5 7 L9 9.5 L13.5 4' }),
      h('path', { d: 'M13.5 4 h3 M13.5 4 v3', transform: 'translate(-2 0)' }),
      )
    }

    /** Small robot glyph for the AI digest button. */
    function RobotIcon(props) {
      return h('svg', {
        'aria-hidden': true,
        viewBox: '0 0 16 16',
        width: 14,
        height: 14,
        ...props,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.4,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      },
      h('rect', { x: 3, y: 5.5, width: 10, height: 7.5, rx: 2 }),
      h('path', { d: 'M8 5.5 V3' }),
      h('circle', { cx: 8, cy: 2.2, r: 1 }),
      h('circle', { cx: 6, cy: 9, r: 0.9, fill: 'currentColor', stroke: 'none' }),
      h('circle', { cx: 10, cy: 9, r: 0.9, fill: 'currentColor', stroke: 'none' }),
      h('path', { d: 'M6.2 11.2 h3.6' }),
      )
    }

    function formatCount(n) {
      return typeof n === 'number' ? n.toLocaleString('en-US') : '–'
    }

    function shortTime(iso) {
      const d = new Date(iso)
      if (Number.isNaN(d.getTime())) return ''
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    const PERIODS = ['daily', 'weekly', 'monthly']

    /** One repository row: rank, name link, description, stars, growth, and its AI digest when present. */
    function RepoRow({ t, repo, index, period, digest }) {
      const hasDigest = digest && !digest.error
      return h('li', { className: 'gh-trend-row' },
        h('div', { className: 'gh-trend-rank', 'aria-hidden': true }, String(index + 1)),
        h('div', { className: 'gh-trend-main' },
          h('a', {
            className: 'gh-trend-name',
            href: repo.url,
            target: '_blank',
            rel: 'noreferrer',
            title: t('panel.openOnGithub') ?? repo.url,
          }, repo.fullName),
          h('div', { className: 'gh-trend-desc' }, repo.description || t('panel.noDescription')),
          h('div', { className: 'gh-trend-meta' },
            repo.language ? h('span', { className: 'gh-trend-lang' }, repo.language) : null,
            h('span', { className: 'gh-trend-stars' }, t('panel.stars', { count: formatCount(repo.stars) })),
            typeof repo.periodStars === 'number'
              ? h('span', { className: 'gh-trend-delta' }, t(`panel.periodStars.${period}`, { count: formatCount(repo.periodStars) }))
              : null,
          ),
          digest && digest.error
            ? h('div', { className: 'gh-trend-ai-unavailable' }, t('panel.aiUnavailable'))
            : hasDigest
              ? h('div', { className: 'gh-trend-ai' },
                digest.highlights && digest.highlights.length > 0
                  ? h('div', { className: 'gh-trend-ai-block' },
                    h('span', { className: 'gh-trend-ai-label gh-trend-ai-label-hl' }, t('panel.highlights')),
                    h('span', { className: 'gh-trend-ai-list' }, digest.highlights.join('；')))
                  : null,
                digest.summary ? h('div', { className: 'gh-trend-ai-summary' }, digest.summary) : null,
                digest.features && digest.features.length > 0
                  ? h('div', { className: 'gh-trend-ai-block' },
                    h('span', { className: 'gh-trend-ai-label' }, t('panel.features')),
                    h('span', { className: 'gh-trend-ai-list' }, digest.features.join('；')))
                  : null,
                digest.useCases && digest.useCases.length > 0
                  ? h('div', { className: 'gh-trend-ai-block' },
                    h('span', { className: 'gh-trend-ai-label' }, t('panel.useCases')),
                    h('span', { className: 'gh-trend-ai-list' }, digest.useCases.join('；')))
                  : null,
                digest.getStarted
                  ? h('div', { className: 'gh-trend-ai-block' },
                    h('span', { className: 'gh-trend-ai-label' }, t('panel.getStarted')),
                    h('code', { className: 'gh-trend-ai-cmd' }, digest.getStarted))
                  : null,
                digest.caveats && digest.caveats.length > 0
                  ? h('div', { className: 'gh-trend-ai-block' },
                    h('span', { className: 'gh-trend-ai-label gh-trend-ai-label-warn' }, t('panel.caveats')),
                    h('span', { className: 'gh-trend-ai-list' }, digest.caveats.join('；')))
                  : null,
              )
              : null,
        ),
      )
    }

    /** The panel body: period tabs, data list, AI digest, and status states. */
    function TrendingPanel(props) {
      const t = typeof props.t === 'function' ? props.t : (key) => key
      const [period, setPeriod] = useState('daily')
      const [data, setData] = useState(null)
      const [loading, setLoading] = useState(false)
      const [error, setError] = useState(null)
      // AI digest state is per period: switching tabs never mixes status, and a
      // request keeps running and lands in its own tab when it settles.
      const [aiByPeriod, setAiByPeriod] = useState(() => new Map())

      const setAiState = useCallback((which, updater) => {
        setAiByPeriod((prev) => {
          const next = new Map(prev)
          next.set(which, updater(prev.get(which) ?? { status: 'idle', error: null, byName: new Map() }))
          return next
        })
      }, [])

      const generationRef = useRef(0)

      const load = useCallback(async (which, { force = false } = {}) => {
        const generation = ++generationRef.current
        setLoading(true)
        setError(null)
        try {
          const response = await fetch(`${ROUTE}?period=${which}&limit=10&_=${force ? Date.now() : ''}`, {
            headers: { accept: 'application/json' },
          })
          if (!response.ok) {
            let message = `HTTP ${response.status}`
            try {
              const body = await response.json()
              if (body && typeof body.error === 'string') message = body.error
            } catch { /* status line is enough */ }
            throw new Error(message)
          }
          const body = await response.json()
          if (generationRef.current !== generation) return
          setData(body)
        } catch (err) {
          if (generationRef.current !== generation) return
          setError(err instanceof Error ? err.message : String(err))
        } finally {
          if (generationRef.current === generation) setLoading(false)
        }
      }, [])

      const loadAi = useCallback(async (which, repos) => {
        setAiState(which, (prev) => ({ ...prev, status: 'loading', error: null }))
        try {
          const names = (repos ?? []).map(repo => repo.fullName).filter(Boolean)
          const response = await fetch(`${ROUTE_AI}?period=${which}&limit=${Math.max(names.length, 1)}`, {
            headers: { accept: 'application/json' },
          })
          const body = await response.json().catch(() => null)
          if (!response.ok || !body || !Array.isArray(body.repos)) {
            const message = body && typeof body.error === 'string' ? body.error : `HTTP ${response.status}`
            throw new Error(message)
          }
          setAiState(which, (prev) => {
            const byName = new Map(prev.byName)
            for (const digest of body.repos) {
              if (digest && typeof digest.fullName === 'string') byName.set(digest.fullName, digest)
            }
            return { status: 'done', error: null, byName }
          })
        } catch (err) {
          setAiState(which, (prev) => ({ ...prev, status: 'error', error: err instanceof Error ? err.message : String(err) }))
        }
      }, [setAiState])

      useEffect(() => {
        void load(period)
        return () => { generationRef.current += 1 }
      }, [period, load])

      const ai = aiByPeriod.get(period) ?? { status: 'idle', error: null, byName: new Map() }

      const sourceLabel = data
        ? data.cached
          ? t('panel.source.cache')
          : data.source === 'api' ? t('panel.source.api') : t('panel.source.web')
        : null

      return h('div', { className: 'gh-trend' },
        h('style', null, PANEL_CSS),
        h('div', { className: 'gh-trend-toolbar', role: 'tablist', 'aria-label': t('tab.title') },
          PERIODS.map(which => h('button', {
            key: which,
            type: 'button',
            role: 'tab',
            'aria-selected': which === period,
            className: `gh-trend-tab${which === period ? ' is-active' : ''}`,
            onClick: () => setPeriod(which),
          }, t(`panel.${which}`))),
          h('button', {
            type: 'button',
            className: `gh-trend-ai-btn${ai.status === 'loading' ? ' is-busy' : ''}${ai.status === 'done' ? ' is-done' : ''}`,
            onClick: () => void loadAi(period, data?.repos),
            disabled: loading || ai.status === 'loading' || ai.status === 'done' || !data || !Array.isArray(data.repos) || data.repos.length === 0,
            'aria-busy': ai.status === 'loading',
            title: ai.status === 'loading' ? t('panel.aiLoading') : t('panel.aiButton'),
          },
          h(RobotIcon, null),
          h('span', null, ai.status === 'loading' ? t('panel.aiButtonBusy') : ai.status === 'done' ? t('panel.aiDone') : t('panel.aiButton')),
          ),
        ),
        ai.status === 'loading' ? h('div', { className: 'gh-trend-note' }, t('panel.aiLoading')) : null,
        ai.status === 'error' ? h('div', { className: 'gh-trend-error' },
          h('div', null, `${t('panel.aiFailed')}: ${ai.error}`),
          h('button', { type: 'button', className: 'gh-trend-retry', onClick: () => void loadAi(period, data?.repos) }, t('panel.retry')),
        ) : null,
        h('div', { className: 'gh-trend-status' },
          data && !loading
            ? `${t('panel.updated', { time: shortTime(data.generatedAt) })} · ${sourceLabel}`
            : null,
        ),
        loading && !data ? h('div', { className: 'gh-trend-note' }, t('panel.loading')) : null,
        error ? h('div', { className: 'gh-trend-error' },
          h('div', null, `${t('panel.loadFailed')}: ${error}`),
          h('button', { type: 'button', className: 'gh-trend-retry', onClick: () => void load(period, { force: true }) }, t('panel.retry')),
        ) : null,
        h('ol', { className: 'gh-trend-list' },
          (data?.repos ?? []).map((repo, index) => h(RepoRow, {
            key: repo.fullName ?? index, t, repo, index, period, digest: ai.byName.get(repo.fullName),
          })),
        ),
        data && Array.isArray(data.repos) && data.repos.length === 0 && !loading
          ? h('div', { className: 'gh-trend-note' }, t('panel.empty'))
          : null,
        h('div', { className: 'gh-trend-hint' }, t('panel.viewInChat')),
      )
    }

    const PANEL_CSS = `
.gh-trend { display: flex; flex-direction: column; gap: 8px; height: 100%; padding: 10px 12px; overflow-y: auto; box-sizing: border-box; }
.gh-trend-toolbar { display: flex; align-items: center; gap: 4px; }
.gh-trend-tab { appearance: none; border: 1px solid transparent; background: transparent; color: var(--dsw-alias-label-secondary); border-radius: 8px; padding: 4px 10px; font: inherit; cursor: pointer; }
.gh-trend-tab:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
.gh-trend-tab.is-active { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l1); }
.gh-trend-refresh { appearance: none; margin-left: auto; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); border-radius: 8px; width: 28px; height: 28px; font: inherit; cursor: pointer; }
.gh-trend-refresh:disabled { color: var(--dsw-alias-state-idle-primary); cursor: default; }
.gh-trend-status { color: var(--dsw-alias-label-secondary); font-size: 11px; min-height: 14px; }
.gh-trend-note { color: var(--dsw-alias-label-secondary); font-size: 12px; padding: 8px 0; }
.gh-trend-error { color: var(--dsw-alias-state-error-primary); font-size: 12px; display: flex; flex-direction: column; gap: 6px; padding: 8px 0; align-items: flex-start; }
.gh-trend-retry { appearance: none; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 4px 10px; font: inherit; cursor: pointer; }
.gh-trend-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.gh-trend-row { display: flex; gap: 10px; padding: 8px; border-radius: 10px; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); }
.gh-trend-rank { flex: none; width: 20px; text-align: center; color: var(--dsw-alias-label-secondary); font-size: 12px; padding-top: 2px; }
.gh-trend-main { min-width: 0; flex: 1; }
.gh-trend-name { color: var(--dsw-alias-brand-primary); font-weight: 600; font-size: 13px; text-decoration: none; word-break: break-all; }
.gh-trend-name:hover { text-decoration: underline; }
.gh-trend-desc { color: var(--dsw-alias-label-primary); font-size: 12px; margin-top: 2px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.gh-trend-meta { display: flex; flex-wrap: wrap; gap: 8px; color: var(--dsw-alias-label-secondary); font-size: 11px; margin-top: 4px; }
.gh-trend-delta { color: var(--dsw-alias-state-success-primary); }
.gh-trend-ai-btn { appearance: none; margin-left: auto; display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-brand-primary); border-radius: 8px; padding: 4px 12px; font: inherit; font-size: 12px; cursor: pointer; }
.gh-trend-ai-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.gh-trend-ai-btn:disabled { border-color: var(--dsw-alias-border-l1); color: var(--dsw-alias-state-idle-primary); cursor: default; }
.gh-trend-ai-btn.is-busy { border-style: dashed; animation: gh-trend-pulse 1.2s ease-in-out infinite; }
.gh-trend-ai-btn.is-done { border-style: solid; color: var(--dsw-alias-state-success-primary); border-color: var(--dsw-alias-state-success-primary); cursor: default; }
@keyframes gh-trend-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
.gh-trend-ai { margin-top: 6px; padding: 6px 8px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); border-left: 2px solid var(--dsw-alias-brand-primary); display: flex; flex-direction: column; gap: 3px; }
.gh-trend-ai-summary { color: var(--dsw-alias-label-primary); font-size: 12px; }
.gh-trend-ai-block { color: var(--dsw-alias-label-secondary); font-size: 11px; display: flex; gap: 6px; }
.gh-trend-ai-label { flex: none; color: var(--dsw-alias-brand-primary); font-weight: 600; }
.gh-trend-ai-label-hl { color: var(--dsw-alias-state-warn-primary); }
.gh-trend-ai-label-warn { color: var(--dsw-alias-state-error-primary); }
.gh-trend-ai-list { min-width: 0; word-break: break-word; }
.gh-trend-ai-cmd { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: var(--dsw-alias-label-primary); word-break: break-all; }
.gh-trend-ai-unavailable { color: var(--dsw-alias-state-idle-primary); font-size: 11px; margin-top: 4px; }
.gh-trend-hint { color: var(--dsw-alias-label-secondary); font-size: 11px; padding-top: 4px; border-top: 1px solid var(--dsw-alias-border-l1); }
`

    return {
      inject: ['slots', 'locale', 'sidebarRightTabs'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, DICTIONARIES), 'github-trending: dictionaries')
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: PANEL_ID,
          kind: TAB_KIND,
          priority: 'extension',
          title: () => t('tab.title'),
          guide: [{
            id: 'trending',
            order: 50,
            title: () => t('guide.title'),
            description: () => t('guide.description'),
            icon: TrendingIcon,
          }],
        }), 'github-trending: tab type')
        ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: PANEL_ID,
          locale: NS,
        }, TrendingPanel)), 'github-trending: panel body')
      },
    }
  },
})
