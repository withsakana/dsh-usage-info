window.__ModuleLoader__.load({
  id: 'dsh-usage-info',
  factory(require) {
    const React = require('react')
    const { useState, useEffect, useMemo, useRef, useCallback } = React
    const h = React.createElement
    const NS = 'dsh-usage-info'
    const API = '/dsh-usage-info/api'
    const AUDIO = '/dsh-usage-info/audio/'
    const SETTINGS_EVENT = 'dsh-usage-info:open-settings'
    const SETTINGS_FLAG = 'dsh-usage-info:open-settings'
    const HOT_MONEY = 'CNY'

    const DAY_MS = 86400000
    const SH_OFFSET = 8 * 3600000
    const AUDIO_CHOICES = ['cost-default', 'task-end-a', 'minecraft-exp-orb']
    const RATE_FIELDS = ['input', 'cacheRead', 'cacheWrite', 'output', 'reasoning']

    // Client dictionary. English falls back to Chinese for long explanatory
    // paragraphs; primary navigation and controls are translated.
    const ZH = {
      'app.name': '用量信息',
      'app.subtitle': '来自本机会话日志的真实 usage',
      'app.settings': '设置',
      'app.exportCsv': '导出 CSV',
      'app.exportJson': '导出 JSON',
      'app.exported': '导出已生成',
      'app.exportFailed': '导出失败',
      'app.syncOffline': '同步暂时中断，显示上次数据',
      'app.loading': '正在读取会话索引…',
      'app.loadError': '无法读取用量数据',
      'app.retry': '重试',
      'app.empty': '暂无会话用量记录',
      'app.emptyHint': '开始一轮 DSH 对话后，这里会显示真实 token 与估算成本。',
      'app.generated': '数据生成于 {time}',
      'filter.label': '时间范围',
      'filter.today': '今日',
      'filter.7d': '近 7 天',
      'filter.30d': '近 30 天',
      'filter.custom': '自定义',
      'filter.from': '开始日期',
      'filter.to': '结束日期',
      'stat.tokens': '总 token 消耗',
      'stat.sessions': '会话数量',
      'stat.cost': '估算成本',
      'stat.budgetRemaining': '本月预算剩余',
      'stat.tokensHint': '来自真实会话 usage，含 reasoning 输出',
      'stat.sessionsHint': '范围内有模型请求的独立会话（含子代理）',
      'stat.costHint': '按当前单价表估算，不是官方账单',
      'stat.budgetHint': '按自然月估算成本，与页面筛选区间独立；默认预算取当前余额',
      'stat.budgetFromBalance': '默认取余额',
      'stat.noBudget': '未设置预算',
      'stat.setBudget': '设置预算',
      'stat.monthUsedBudget': '本月已用 ¥{used} / 预算 ¥{budget}',
      'stat.monthUsedOnly': '本月已用 ¥{used} · 未设置预算',
      'stat.unpriced': '{count} 次未计价',
      'stat.partial': '另有 {count} 次未计价',
      'stat.overBudget': '已超出预算 ¥{amount}',
      'stat.daysLeft': '本月剩 {days} 天',
      'stat.breakdown': '未命中 {input} · 缓存 {cache} · 输出 {output}',
      'stat.sessionsSub': '其中子代理 {count} 个',
      'stat.requests': '模型请求 {count} 次',
      'peak.title': '峰谷时段',
      'peak.peak': '高峰时段',
      'peak.valley': '谷时',
      'peak.cardPeak': '峰时',
      'peak.cardValley': '谷时',
      'peak.nextPeak': '距进入高峰',
      'peak.nextValley': '距进入谷时',
      'peak.nextSwitch': '距下次切换',
      'peak.windows': '工作日高峰 {windows}',
      'peak.weekday': '工作日',
      'peak.weekendDay': '周末 · 全天谷时',
      'peak.holidayDay': '法定节假日 · 全天谷时',
      'peak.band': '今日峰谷时间带',
      'peak.noticeValley': '已进入谷时，当前按谷时单价估算',
      'peak.dismiss': '知道了',
      'peak.currentPeak': '当前：高峰 {window}',
      'peak.currentValley': '当前：谷时（非高峰时段）',
      'peak.timezone': '时区 Asia/Shanghai',
      'sessions.title': '各会话用量',
      'sessions.count': '共 {count} 个',
      'sessions.empty': '所选范围内没有会话用量',
      'sessions.col.session': '会话',
      'sessions.col.requests': '请求',
      'sessions.col.tokens': 'Tokens',
      'sessions.col.cost': '估算成本',
      'sessions.col.last': '最近活动',
      'sessions.detail': '查看明细',
      'sessions.hideDetail': '收起明细',
      'sessions.subagent': '子代理',
      'sessions.turn': '第 {turn} 轮',
      'sessions.status.completed': '已完成',
      'sessions.status.aborted': '已取消',
      'sessions.status.error': '失败',
      'sessions.status.max-tokens': '达到输出上限',
      'sessions.status.interrupted': '中断',
      'sessions.status.unknown': '其他',
      'sessions.turns': '轮次明细',
      'sessions.noTurns': '该范围内暂无已结束轮次',
      'sessions.lastAt': '最近活动 {time}',
      'sessions.unpriced': '未配置单价',
      'sessions.partial': '部分未计价',
      'sessions.cost': '¥{amount}',
      'sessions.breakdown': '未命中 {input} · 缓存命中 {hit} · 缓存写 {write} · 输出 {out}',
      'sessions.workspace': '工作区 {name}',
      'sessions.noUsage': '未报告 usage',
      'sessions.foldHint': '会话按 DSH Session 计数；子代理单独列出。',
      'charts.title': '模型调用统计',
      'charts.toggle': '展开四幅统计图',
      'charts.toggleClose': '收起统计图',
      'charts.hint': '点击展开 · 默认收起',
      'charts.closeHint': '点击收起',
      'charts.count': '4 幅统计图',
      'charts.model': '模型',
      'charts.requests': 'API 请求次数',
      'charts.tokens': 'Tokens',
      'charts.toolSearch': 'tool-search API 请求次数',
      'charts.serverSearch': 'server-tool-search API 请求次数',
      'charts.requestsHint': 'assistant/message + assistant/attempt 记录',
      'charts.tokensHint': '真实 usage：未命中输入 + 缓存读 + 缓存写 + 输出',
      'charts.toolHint': 'DSH web_search 工具调用记录',
      'charts.serverHint': 'web/deepseek-search-llm-request 辅助搜索请求记录',
      'charts.noData': '所选范围内暂无该模型记录',
      'charts.empty': '暂无可展示的模型调用',
      'cost.title': '消费金额（CNY）',
      'cost.heatmap': '日历热力图',
      'cost.bars': '柱状图',
      'cost.less': '少',
      'cost.more': '多',
      'cost.prevYear': '上一年',
      'cost.nextYear': '下一年',
      'cost.year': '{year} 年',
      'cost.noData': '所选范围内暂无消费记录',
      'cost.rangeHint': '颜色只反映所选时间范围；切换年份会把范围设为该自然年。',
      'cost.heatTip': '{date}：¥{cost}，{tokens} tokens，{calls} 次调用',
      'cost.heatTipUnpriced': '{date}：未配置单价，{tokens} tokens，{calls} 次调用',
      'cost.zeroTip': '{date}：¥0.00（无用量）',
      'cost.outOfRange': '不在所选时间范围内',
      'cost.unpricedTip': '另有 {count} 次调用未计价，未计入金额',
      'cost.total': '已计价总额',
      'cost.weekday.sun': '日',
      'cost.weekday.mon': '一',
      'cost.weekday.tue': '二',
      'cost.weekday.wed': '三',
      'cost.weekday.thu': '四',
      'cost.weekday.fri': '五',
      'cost.weekday.sat': '六',
      'cost.month': '{month}月',
      'timeline.title': '任务完成记录',
      'timeline.hint': '每个节点对应一次成功完成的 Turn（completed）',
      'timeline.count': '{count} 个完成节点',
      'timeline.empty': '所选范围内暂无已完成任务',
      'timeline.loadMore': '显示更多（还有 {count} 条）',
      'timeline.turn': '第 {turn} 轮',
      'timeline.allDone': '已完成',
      'timeline.notice': '任务节点只取正常完成的 turn/end；失败或取消的调用仍计入 token 与成本。',
      'settings.title': '用量信息设置',
      'settings.close': '收起设置',
      'settings.save': '保存设置',
      'settings.saving': '保存中…',
      'settings.saved': '设置已保存',
      'settings.saveError': '保存失败，请检查输入',
      'settings.cancel': '取消',
      'settings.budgetTitle': '本月预算（CNY）',
      'settings.budgetHelp': '留空时默认跟随当前剩余余额（每次余额刷新后自动更新）；填写则使用固定预算。预算按 Asia/Shanghai 自然月计算，与上方时间筛选无关。',
      'settings.budgetAuto': '跟随当前余额',
      'settings.priceTitle': '模型单价（元 / 百万 tokens）',
      'settings.priceHelp': '未命中输入不含缓存；缓存命中、缓存写入分别计价；reasoning 已包含在 output 内，只拆一次，不会重复加。',
      'settings.priceSource': '默认来源：DeepSeek 官方模型与价格，读取于 {date}。修改单价会重算全部估算。',
      'settings.addModel': '添加模型',
      'settings.remove': '删除',
      'settings.offPeak': '谷时',
      'settings.peak': '高峰',
      'settings.inputMiss': '未命中输入',
      'settings.cacheRead': '缓存命中',
      'settings.cacheWrite': '缓存写入',
      'settings.output': '输出',
      'settings.reasoning': 'Reasoning',
      'settings.modelName': '模型名',
      'settings.unknownModels': '未配置单价的模型：{models}',
      'settings.priceNote': '成本为估算，不等于 DeepSeek 官方账单。',
      'settings.priceMissing': '该模型还没有单价，相关调用不会按 ¥0.00 计入。',
      'settings.peakTitle': '峰谷时段（Asia/Shanghai）',
      'settings.peakWindows': '工作日高峰时间窗（时）',
      'settings.addWindow': '添加时段',
      'settings.start': '开始',
      'settings.end': '结束',
      'settings.windowRemove': '删除时段',
      'settings.weekendValley': '周末全天谷时',
      'settings.holidayValley': '法定节假日全天谷时',
      'settings.holidays': '法定节假日（每行 YYYY-MM-DD）',
      'settings.reminder': '进入谷时提醒（页面内，不弹窗）',
      'settings.soundTitle': '任务完成提示音',
      'settings.soundEnable': '启用本插件任务提示音',
      'settings.soundChoice': '音效',
      'settings.volume': '音量 {percent}%',
      'settings.preview': '试听',
      'settings.dedupe': '检测到小鲸鱼正在播放时，本插件默认不重复播放（推荐）',
      'settings.allowWithWhale': '即使小鲸鱼正在播放，也播放本插件音效（可能双响）',
      'settings.whaleStatus': '小鲸鱼：{installed}；任务结束音：{sound}；每轮消耗气泡：{bubble}',
      'settings.on': '开',
      'settings.off': '关',
      'settings.whaleUnknown': '设置不可读（按默认开启处理）',
      'settings.soundStandby': '当前由小鲸鱼播放，本插件待命以避免双响。',
      'settings.soundActiveNow': '当前本插件会播放任务完成提示音。',
      'settings.soundOffNow': '本插件任务提示音已关闭。',
      'settings.soundScope': '只在主会话正常完成的 Turn 触发，每轮最多一次；子代理完成不触发。',
      'settings.soundPreviewFailed': '试听失败，请检查浏览器是否允许播放音频。',
      'settings.uiTitle': '界面元素',
      'settings.showCard': '显示左下角余额卡片',
      'settings.showTurn': '显示每轮对话后的「本轮消耗」行',
      'settings.bubbleNotice': '小鲸鱼的每轮消耗气泡当前为开；本插件在会话尾部显示文字行。若只想保留一处，请关闭二者之一。',
      'settings.sections': '设置分区',
      'settings.openPricing': '配置单价',
      'balance.title': 'DSH 剩余金额',
      'balance.updated': '更新于 {when}',
      'balance.updating': '正在刷新…',
      'balance.offline': '暂时无法更新，沿用最近余额',
      'balance.loading': '正在读取余额…',
      'balance.noData': '未配置余额',
      'balance.noDataHint': '请配置 DEEPSEEK_API_KEY，或在 DSH「设置 → 账号与余额」登录 DeepSeek 账号。',
      'balance.noDataUnconfigured': '未配置 API key，且尚未登录 DeepSeek 账号。',
      'balance.source.apiKey': 'API key',
      'balance.source.account': 'DeepSeek 账号',
      'balance.usedPct': '{pct}% 已用',
      'balance.noBudget': '未设置预算',
      'balance.budgetLine': '本月已用 ¥{used} / ¥{budget}',
      'balance.budgetUsed': '本月已用 {pct}%',
      'balance.budgetAmount': '¥{used} / ¥{budget}',
      'balance.monthUsed': '本月已用 ¥{used}',
      'balance.daysLeft': '本月剩余 {days} 天',
      'balance.retryHint': '将自动重试',
      'balance.outOf': '已超出预算 ¥{amount}',
      'balance.staleNote': '显示上次成功余额',
      'balance.unknownError': '余额暂时不可用，稍后自动重试',
      'balance.error.unauthorized': 'API key 无效或已过期',
      'balance.error.rate-limit': '请求过于频繁，稍后自动重试',
      'balance.error.http-error': '余额接口暂时不可用',
      'balance.error.invalid-response': '余额接口返回异常',
      'balance.error.timeout': '连接超时，将自动重试',
      'balance.error.network': '网络暂不可用，将自动重试',
      'balance.error.account-service': '当前 DSH 没有账号余额服务',
      'balance.error.account-not-ready': '账号余额接口未就绪',
      'balance.error.account-no-wallet': '账号没有余额钱包',
      'balance.error.not-signed-in': '尚未登录 DeepSeek 账号',
      'balance.error.credentials-error': '读取 DSH 凭据失败',
      'balance.error.no-credentials-service': 'DSH 凭据服务不可用',
      'balance.error.unexpected': '余额暂时不可用',
      'turn.prefix': '本轮消耗',
      'turn.unpriced': '未配置单价',
      'turn.partial': '{amount} + {count} 次未计价',
      'turn.configure': '去配置单价',
      'turn.hint': '按这一轮真实 usage 与当前单价表估算',
      'turn.partialTag': '部分未计价',
      'turn.openSettings': '打开单价设置',
      'time.justNow': '刚刚',
      'time.minutesAgo': '{n} 分钟前',
      'time.hoursAgo': '{n} 小时前',
      'time.daysAgo': '{n} 天前',
      'time.notYet': '尚未更新',
      'time.daysUnit': '{n} 天',
      'common.close': '关闭',
      'common.loading': '加载中…',
      'common.retry': '重试',
      'common.unknownModel': '未知模型',
      'a11y.openSettings': '打开用量信息设置',
      'a11y.refreshBalance': '刷新余额',
      'a11y.expandCharts': '展开统计图',
      'a11y.collapseCharts': '收起统计图',
      'a11y.expandTimeline': '展开任务完成记录',
      'a11y.collapseTimeline': '收起任务完成记录',
      'notes.title': '数据口径',
      'notes.body': 'Token 来自 DSH 会话记录中的真实 usage：inputTokens 仅未命中输入，cacheReadTokens / cacheWriteTokens 单独统计，reasoningTokens 已包含在 outputTokens 内。成本按发生时刻的峰谷价和当前单价表估算；未知单价不计为 0。日期按 Asia/Shanghai。',
      'missingUsage': '另有 {count} 次模型调用未报告 usage，未计入 token 与成本。',
      'subagentCount': '含子代理 {count} 个',
    }

    // English is intentionally focused on visible labels. Longer explanatory
    // paragraphs fall back to Chinese through the locale chain.
    const EN = {
      'app.name': 'Usage info',
      'app.subtitle': 'Real usage from local session logs',
      'app.settings': 'Settings',
      'app.exportCsv': 'Export CSV',
      'app.exportJson': 'Export JSON',
      'app.exported': 'Export ready',
      'app.exportFailed': 'Export failed',
      'app.syncOffline': 'Sync paused; showing the last data',
      'app.loading': 'Reading session index…',
      'app.loadError': 'Could not load usage data',
      'app.retry': 'Retry',
      'filter.label': 'Time range',
      'filter.today': 'Today',
      'filter.7d': 'Last 7 days',
      'filter.30d': 'Last 30 days',
      'filter.custom': 'Custom',
      'filter.from': 'Start date',
      'filter.to': 'End date',
      'stat.tokens': 'Total tokens',
      'stat.sessions': 'Sessions',
      'stat.cost': 'Estimated cost',
      'stat.budgetRemaining': 'Monthly budget left',
      'stat.setBudget': 'Set budget',
      'stat.noBudget': 'No budget set',
      'stat.budgetHint': 'Monthly estimate, independent of the selected range; defaults to the current balance',
      'stat.budgetFromBalance': 'balance default',
      'peak.title': 'Peak / valley periods',
      'peak.peak': 'Peak',
      'peak.valley': 'Valley',
      'peak.cardPeak': 'Peak',
      'peak.cardValley': 'Valley',
      'peak.nextSwitch': 'Next switch in',
      'peak.nextPeak': 'Next peak in',
      'peak.nextValley': 'Next valley in',
      'peak.weekendDay': 'Weekend · valley all day',
      'peak.holidayDay': 'Holiday · valley all day',
      'peak.weekday': 'Weekday',
      'sessions.title': 'Usage by session',
      'sessions.col.session': 'Session',
      'sessions.col.requests': 'Requests',
      'sessions.col.tokens': 'Tokens',
      'sessions.col.cost': 'Est. cost',
      'sessions.col.last': 'Last activity',
      'sessions.subagent': 'Subagent',
      'sessions.detail': 'Details',
      'sessions.hideDetail': 'Hide details',
      'charts.title': 'Model call statistics',
      'charts.requests': 'API requests',
      'charts.tokens': 'Tokens',
      'charts.toolSearch': 'tool-search API requests',
      'charts.serverSearch': 'server-tool-search API requests',
      'charts.count': '4 charts',
      'cost.title': 'Spending (CNY)',
      'cost.heatmap': 'Calendar heatmap',
      'cost.bars': 'Bar chart',
      'cost.less': 'Less',
      'cost.more': 'More',
      'cost.prevYear': 'Previous year',
      'cost.nextYear': 'Next year',
      'timeline.title': 'Completed tasks',
      'timeline.empty': 'No completed tasks in this range',
      'timeline.loadMore': 'Show more',
      'settings.title': 'Usage info settings',
      'settings.save': 'Save settings',
      'settings.saving': 'Saving…',
      'settings.cancel': 'Cancel',
      'settings.close': 'Close settings',
      'settings.budgetTitle': 'Monthly budget (CNY)',
      'settings.budgetHelp': 'Leave blank to follow the current remaining balance (updated with every balance refresh); enter a value for a fixed budget. The monthly period uses Asia/Shanghai and is independent of the range above.',
      'settings.budgetAuto': 'Follow current balance',
      'settings.priceTitle': 'Model rates (CNY / million tokens)',
      'settings.addModel': 'Add model',
      'settings.remove': 'Remove',
      'settings.peakTitle': 'Peak windows (Asia/Shanghai)',
      'settings.addWindow': 'Add window',
      'settings.soundTitle': 'Task completion sound',
      'settings.preview': 'Preview',
      'settings.uiTitle': 'Interface',
      'settings.offPeak': 'Valley',
      'settings.peak': 'Peak',
      'balance.title': 'DSH balance',
      'balance.updated': 'Updated {when}',
      'balance.updating': 'Refreshing…',
      'balance.loading': 'Reading balance…',
      'balance.noBudget': 'No budget set',
      'balance.budgetUsed': '{pct}% used this month',
      'balance.budgetAmount': '¥{used} / ¥{budget}',
      'turn.prefix': 'This turn',
      'turn.unpriced': 'Price not configured',
      'turn.configure': 'Configure rates',
      'turn.partialTag': 'partly unpriced',
      'time.justNow': 'just now',
      'time.minutesAgo': '{n} min ago',
      'time.hoursAgo': '{n} hr ago',
      'time.daysAgo': '{n} d ago',
      'common.retry': 'Retry',
      'common.close': 'Close',
      'common.loading': 'Loading…',
    }
    const EN_FALLBACK = Object.assign({}, ZH, EN)

    function clone(value) {
      return JSON.parse(JSON.stringify(value))
    }

    function pad2(n) {
      return String(Math.max(0, Math.floor(Number(n) || 0))).padStart(2, '0')
    }

    function shParts(ms) {
      const d = new Date(Number(ms) + SH_OFFSET)
      return {
        year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(),
        weekday: d.getUTCDay(), hour: d.getUTCHours(), minute: d.getUTCMinutes(), second: d.getUTCSeconds(),
      }
    }

    function shDayKey(ms) {
      return new Date(Number(ms) + SH_OFFSET).toISOString().slice(0, 10)
    }

    function dayStartMs(day) {
      return Date.parse(String(day) + 'T00:00:00+08:00')
    }

    function endOfDayMs(day) {
      return dayStartMs(day) + DAY_MS - 1
    }

    function addDays(day, count) {
      return shDayKey(dayStartMs(day) + count * DAY_MS)
    }

    function isDateKey(value) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false
      const parsed = Date.parse(String(value) + 'T00:00:00Z')
      return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === value
    }

    function formatInt(value) {
      const n = Number(value) || 0
      return Math.round(n).toLocaleString()
    }

    function formatCompact(value) {
      const n = Number(value) || 0
      if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2) + 'B'
      if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1) + 'M'
      if (Math.abs(n) >= 1e4) return (n / 1e3).toFixed(1) + 'k'
      return formatInt(n)
    }

    function roundPrecise(value) {
      const n = Number(value)
      return Number.isFinite(n) ? Math.round((n + Number.EPSILON) * 1e8) / 1e8 : 0
    }

    function round2(value) {
      const n = Number(value)
      if (!Number.isFinite(n)) return 0
      const r = Math.round((n + Math.sign(n) * Number.EPSILON) * 100) / 100
      return Object.is(r, -0) ? 0 : r
    }

    function cny(value, withSymbol = true) {
      const n = Number(value)
      if (!Number.isFinite(n)) return '—'
      const sign = n < 0 ? '-' : ''
      const text = Math.abs(n).toFixed(2)
      return sign + (withSymbol ? '¥' : '') + text
    }

    function shTime(ms) {
      const p = shParts(ms)
      return pad2(p.hour) + ':' + pad2(p.minute)
    }

    function shDateTime(ms) {
      const p = shParts(ms)
      return p.year + '-' + pad2(p.month) + '-' + pad2(p.day) + ' ' + pad2(p.hour) + ':' + pad2(p.minute)
    }

    function shShortDate(ms) {
      const p = shParts(ms)
      return (p.month === 1 && p.day === 1) ? p.year + '年' : p.month + '月' + p.day + '日'
    }

    function shFullDate(ms) {
      const p = shParts(ms)
      return p.year + '-' + pad2(p.month) + '-' + pad2(p.day)
    }

    function relativeTime(ms, now, t) {
      if (!ms) return t('time.notYet')
      const diff = Math.max(0, now - ms)
      if (diff < 60000) return t('time.justNow')
      if (diff < 3600000) return t('time.minutesAgo', { n: Math.floor(diff / 60000) })
      if (diff < DAY_MS) return t('time.hoursAgo', { n: Math.floor(diff / 3600000) })
      return t('time.daysAgo', { n: Math.floor(diff / DAY_MS) })
    }

    function daysInMonth(year, month) {
      return new Date(Date.UTC(year, month, 0)).getUTCDate()
    }

    function monthBounds(now) {
      const p = shParts(now)
      const first = p.year + '-' + pad2(p.month) + '-01'
      const last = p.year + '-' + pad2(p.month) + '-' + pad2(daysInMonth(p.year, p.month))
      return { first, last, startMs: dayStartMs(first), endMs: endOfDayMs(last), daysLeft: daysInMonth(p.year, p.month) - p.day }
    }

    function resolveRange(preset, customFrom, customTo, now) {
      const today = shDayKey(now)
      let from = today
      let to = today
      if (preset === '7d') from = addDays(today, -6)
      else if (preset === '30d') from = addDays(today, -29)
      else if (preset === 'custom') {
        from = isDateKey(customFrom) ? customFrom : today
        to = isDateKey(customTo) ? customTo : today
      }
      if (dayStartMs(from) > dayStartMs(to)) {
        const tmp = from
        from = to
        to = tmp
      }
      return { from, to, startMs: dayStartMs(from), endMs: endOfDayMs(to) }
    }

    function summarize(list) {
      let input = 0
      let hit = 0
      let write = 0
      let output = 0
      let reasoning = 0
      let tokens = 0
      let cost = 0
      let priced = 0
      let unpriced = 0
      let calls = 0
      for (const c of list || []) {
        calls++
        input += c.inputTokens || 0
        hit += c.cacheReadTokens || 0
        write += c.cacheWriteTokens || 0
        output += c.outputTokens || 0
        reasoning += c.reasoningTokens || 0
        tokens += c.totalTokens || 0
        if (c.costStatus === 'ok' && typeof c.costCny === 'number' && Number.isFinite(c.costCny)) {
          cost += c.costCny
          priced++
        } else unpriced++
      }
      return {
        input, hit, write, output, reasoning, tokens, calls, priced, unpriced,
        cost: priced ? roundPrecise(cost) : null,
        costStatus: unpriced === 0 ? (priced ? 'ok' : 'empty') : (priced ? 'partial' : 'unpriced'),
      }
    }

    function filterSnapshot(snapshot, startMs, endMs) {
      const inside = (time) => Number(time) >= startMs && Number(time) <= endMs
      const out = []
      for (const session of snapshot.sessions || []) {
        const contributions = (session.contributions || []).filter((c) => inside(c.time))
        const requests = (session.requests || []).filter((r) => inside(r.time))
        const searches = (session.searches || []).filter((s) => inside(s.time))
        if (!contributions.length && !requests.length && !searches.length) continue
        let lastTime = 0
        for (const c of contributions) if (c.time > lastTime) lastTime = c.time
        for (const r of requests) if (r.time > lastTime) lastTime = r.time
        for (const s of searches) if (s.time > lastTime) lastTime = s.time
        for (const turn of session.turns || []) if (turn.completed && inside(turn.time) && turn.time > lastTime) lastTime = turn.time
        out.push({
          ...session, fContrib: contributions, fRequests: requests, fSearches: searches,
          fSummary: summarize(contributions), lastTime,
        })
      }
      out.sort((a, b) => b.lastTime - a.lastTime)
      return out
    }

    function buildSeries(events, startMs, endMs) {
      const days = []
      const counts = new Map()
      let cursor = dayStartMs(shDayKey(startMs))
      let guard = 0
      while (cursor <= endMs && guard++ < 800) {
        const key = shDayKey(cursor)
        days.push(key)
        counts.set(key, 0)
        cursor += DAY_MS
      }
      for (const event of events || []) {
        const key = shDayKey(event.time)
        if (counts.has(key)) counts.set(key, (counts.get(key) || 0) + 1)
      }
      return days.map((day) => ({ day, value: counts.get(day) || 0 }))
    }

    function buildValueSeries(events, startMs, endMs, getValue) {
      const days = []
      const values = new Map()
      let cursor = dayStartMs(shDayKey(startMs))
      let guard = 0
      while (cursor <= endMs && guard++ < 800) {
        const key = shDayKey(cursor)
        days.push(key)
        values.set(key, 0)
        cursor += DAY_MS
      }
      for (const event of events || []) {
        const key = shDayKey(event.time)
        if (values.has(key)) values.set(key, (values.get(key) || 0) + Number(getValue(event)) || 0)
      }
      return days.map((day) => ({ day, value: values.get(day) || 0 }))
    }

    function downloadText(filename, text, mime) {
      try {
        const blob = new Blob([text], { type: mime })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = filename
        a.style.display = 'none'
        document.body.appendChild(a)
        a.click()
        a.remove()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
        return true
      } catch {
        return false
      }
    }

    function playSound(choice, volume) {
      return new Promise((resolve) => {
        try {
          const audio = new Audio(AUDIO + encodeURIComponent(choice || AUDIO_CHOICES[0]))
          audio.volume = Math.max(0, Math.min(1, Number(volume)))
          const result = audio.play()
          if (result && typeof result.then === 'function') result.then(() => resolve(true), () => resolve(false))
          else resolve(true)
        } catch {
          resolve(false)
        }
      })
    }

    function csvCell(value) {
      let text = value === null || value === undefined ? '' : String(value)
      if (/^[=+\-@]/.test(text)) text = "'" + text
      if (/[",\r\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"'
      return text
    }

    function openSettingsFromOutside(section) {
      try { sessionStorage.setItem(SETTINGS_FLAG, section || 'pricing') } catch {}
      try { window.dispatchEvent(new CustomEvent(SETTINGS_EVENT, { detail: section || 'pricing' })) } catch {}
    }

    // One shared store for all Client slots. Large snapshots are only fetched
    // when the Host's revision changes (or every 30s for time-dependent peak
    // state); the lightweight revision poll runs every 1.5s.
    function createStore() {
      let state = {
        snapshot: null, loading: true, error: null, offline: false,
        revision: null, snapshotAt: 0, completionTick: 0, recentCompletions: [],
      }
      const listeners = new Set()
      const seenCompletions = new Set()
      const baselineAt = Date.now()
      let stopped = false
      let fetching = false
      let timer = null

      function emit() {
        for (const listener of [...listeners]) {
          try { listener(state) } catch {}
        }
      }
      function setState(patch) {
        state = Object.assign({}, state, patch)
        emit()
      }
      async function getJson(path) {
        const response = await fetch(path + (path.indexOf('?') >= 0 ? '&' : '?') + '_=' + Date.now(), {
          cache: 'no-store', credentials: 'same-origin',
        })
        if (!response.ok) throw new Error('HTTP ' + response.status)
        return response.json()
      }
      async function fetchSnapshot() {
        const snap = await getJson(API + '/snapshot')
        const nextSeen = new Set()
        const added = []
        for (const session of snap.sessions || []) {
          for (const turn of session.turns || []) {
            if (!turn.completed) continue
            const id = session.id + ':' + turn.turn
            nextSeen.add(id)
            if (!seenCompletions.has(id)) {
              if (!session.isSubagent && Number(turn.time) > baselineAt) {
                added.push({ id, sessionId: session.id, sessionTitle: session.title, turn: turn.turn, time: turn.time })
              }
            }
          }
        }
        for (const id of nextSeen) seenCompletions.add(id)
        const patch = {
          snapshot: snap, revision: snap.revision, snapshotAt: Date.now(),
          loading: false, error: null, offline: false,
        }
        if (added.length) {
          patch.completionTick = state.completionTick + 1
          patch.recentCompletions = added
        }
        setState(patch)
      }
      async function pollOnce(force = false) {
        if (stopped || fetching) return
        fetching = true
        try {
          if (!state.snapshot || force) {
            await fetchSnapshot()
          } else {
            const rev = await getJson(API + '/revision')
            if (rev.revision !== state.revision || Date.now() - state.snapshotAt > 30000) {
              await fetchSnapshot()
            } else if (state.offline) {
              setState({ offline: false, error: null })
            }
          }
        } catch {
          setState({
            offline: true, loading: false,
            error: state.snapshot ? null : 'network',
          })
        } finally {
          fetching = false
        }
      }
      async function saveSettings(next) {
        const response = await fetch(API + '/settings', {
          method: 'POST', credentials: 'same-origin', cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(next),
        })
        if (!response.ok) throw new Error('settings failed')
        await fetchSnapshot()
      }
      async function refreshBalance() {
        const response = await fetch(API + '/refresh-balance', {
          method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: '{}',
        })
        if (!response.ok) throw new Error('balance refresh failed')
        await fetchSnapshot()
      }
      async function retryIndex() {
        try {
          await fetch(API + '/refresh-index', {
            method: 'POST', credentials: 'same-origin', cache: 'no-store',
            headers: { 'Content-Type': 'application/json' }, body: '{}',
          })
        } catch {}
        await pollOnce(true)
      }
      function start() {
        if (timer) return () => {}
        timer = setInterval(() => { void pollOnce(false) }, 1500)
        void pollOnce(true)
        return () => {
          stopped = true
          if (timer) clearInterval(timer)
          timer = null
        }
      }
      function subscribe(listener) {
        listeners.add(listener)
        return () => listeners.delete(listener)
      }
      return {
        get: () => state,
        subscribe,
        start,
        fetch: () => pollOnce(true),
        refreshBalance,
        saveSettings,
        retryIndex,
      }
    }

    function useStore(store) {
      const [state, setState] = useState(store.get())
      useEffect(() => store.subscribe(setState), [store])
      return state
    }

    function useNow(interval = 15000) {
      const [now, setNow] = useState(Date.now())
      useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), interval)
        return () => clearInterval(id)
      }, [interval])
      return now
    }

    const CSS = `
.dui-page, .dui-page *, .dui-balance-card, .dui-balance-card *, .dui-inline-turn-cost, .dui-inline-turn-cost * { box-sizing: border-box; }
.dui-page { height: 100%; overflow-y: auto; overflow-x: hidden; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.5; }
.dui-page button, .dui-page input, .dui-page select, .dui-page textarea, .dui-balance-card button { font: inherit; }
.dui-page h1, .dui-page h2, .dui-page h3, .dui-page p { margin: 0; }
.dui-inner { width: 100%; max-width: 1280px; margin: 0 auto; padding: 26px 28px 72px; }
.dui-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 16px; }
.dui-title-wrap { display: flex; align-items: center; gap: 10px; }
.dui-title { font-size: 24px; line-height: 32px; font-weight: 650; letter-spacing: -.02em; }
.dui-sub { margin: 4px 0 0 34px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dui-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.dui-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; height: 30px; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); cursor: pointer; font-size: 12px; white-space: nowrap; transition: background .12s, border-color .12s; }
.dui-btn:hover { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l2); }
.dui-btn:focus-visible, .dui-linkbtn:focus-visible, .dui-expand:focus-visible, .dui-icon-btn:focus-visible, .dui-seg-btn:focus-visible, .dui-input:focus-visible, .dui-textarea:focus-visible, .dui-select:focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 60%, transparent); outline-offset: 1px; }
.dui-btn:disabled { opacity: .45; cursor: default; }
.dui-btn.primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
.dui-btn.primary:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 88%, var(--dsw-alias-label-primary)); }
.dui-btn.ghost { border-color: transparent; background: transparent; color: var(--dsw-alias-label-secondary); }
.dui-btn.ghost:hover { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); }
.dui-btn.small { height: 26px; padding: 0 8px; font-size: 11px; }
.dui-icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; background: transparent; border: 1px solid transparent; border-radius: 6px; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.dui-icon-btn:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dui-icon { display: inline-block; flex: none; vertical-align: middle; }
.dui-linkbtn { background: none; border: 0; padding: 0; color: var(--dsw-alias-brand-primary); cursor: pointer; font-size: inherit; line-height: inherit; }
.dui-linkbtn:hover { text-decoration: underline; }
.dui-card { background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; padding: 16px; }
.dui-section { margin-top: 18px; }
.dui-section-head { display: flex; gap: 10px; align-items: center; justify-content: space-between; flex-wrap: wrap; margin-bottom: 9px; }
.dui-section-title-wrap { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.dui-section-title { font-size: 16px; line-height: 23px; font-weight: 650; }
.dui-subtle { font-size: 11px; color: var(--dsw-alias-label-secondary); }
.dui-muted { color: var(--dsw-alias-label-secondary); }
.dui-warn { color: var(--dsw-alias-state-warn-primary); }
.dui-good { color: var(--dsw-alias-state-success-primary); }
.dui-bad { color: var(--dsw-alias-state-error-primary); }
.dui-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.dui-row-between { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.dui-badge { display: inline-flex; align-items: center; height: 18px; padding: 0 6px; border-radius: 4px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); color: var(--dsw-alias-brand-primary); font-size: 10px; line-height: 18px; white-space: nowrap; }
.dui-badge.warn { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 14%, transparent); color: var(--dsw-alias-state-warn-primary); }
.dui-badge.neutral { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.dui-toolbar .dui-subtle { margin-right: 2px; }
.dui-banner { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 10px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 35%, var(--dsw-alias-border-l1)); border-radius: 7px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); font-size: 12px; }
.dui-banner.info { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.dui-banners { display: grid; gap: 6px; margin-top: 10px; }
.dui-filterbar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 11px 12px; margin-bottom: 12px; }
.dui-filterbar label { font-size: 11px; color: var(--dsw-alias-label-secondary); }
.dui-seg { display: inline-flex; align-items: center; gap: 1px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 7px; padding: 2px; }
.dui-seg-btn { height: 25px; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); padding: 0 9px; border-radius: 5px; font-size: 12px; cursor: pointer; white-space: nowrap; }
.dui-seg-btn:hover { color: var(--dsw-alias-label-primary); }
.dui-seg-btn.active { background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); box-shadow: 0 0 0 1px var(--dsw-alias-border-l1); }
.dui-date { height: 28px; padding: 0 6px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 5px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 11px; }
.dui-summary-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.dui-stat { min-height: 126px; display: flex; flex-direction: column; justify-content: space-between; padding: 13px 14px; }
.dui-stat-label { font-size: 11px; color: var(--dsw-alias-label-secondary); display: flex; justify-content: space-between; gap: 5px; align-items: center; }
.dui-stat-value { font-size: 25px; line-height: 30px; font-weight: 650; letter-spacing: -.025em; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dui-stat-value.small { font-size: 18px; line-height: 28px; }
.dui-stat-sub { font-size: 11px; line-height: 1.45; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.dui-stat .dui-linkbtn { font-size: 11px; }
.dui-peak-card { display: grid; grid-template-columns: minmax(230px, .85fr) minmax(320px, 1.6fr); gap: 22px; align-items: center; }
.dui-peak-main { min-width: 0; }
.dui-peak-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 4px; }
.dui-peak-pill { display: inline-flex; align-items: center; height: 22px; padding: 0 9px; border-radius: 5px; font-size: 12px; font-weight: 600; border: 1px solid var(--dsw-alias-border-l1); }
.dui-peak-pill.peak { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 15%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-warn-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 42%, var(--dsw-alias-border-l1)); }
.dui-peak-pill.valley { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 15%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 42%, var(--dsw-alias-border-l1)); }
.dui-peak-count { font-size: 20px; line-height: 27px; font-weight: 650; letter-spacing: -.015em; font-variant-numeric: tabular-nums; }
.dui-peak-band { position: relative; height: 26px; margin-top: 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
.dui-peak-seg { position: absolute; top: 0; bottom: 0; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 32%, transparent); border-left: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 55%, transparent); border-right: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 55%, transparent); }
.dui-peak-axis { display: flex; justify-content: space-between; margin-top: 3px; font-size: 10px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.dui-defaults { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.dui-table-wrap { border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; overflow-x: auto; background: var(--dsw-alias-bg-layer-1); }
.dui-table { width: 100%; border-collapse: collapse; min-width: 760px; }
.dui-table th { text-align: left; padding: 9px 12px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 500; white-space: nowrap; }
.dui-table td { padding: 10px 12px; border-top: 1px solid var(--dsw-alias-border-l1); vertical-align: middle; }
.dui-table .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.dui-table th.num { text-align: right; }
.dui-expand { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 0; border: 0; background: transparent; color: inherit; text-align: left; cursor: pointer; }
.dui-expand:hover .dui-expand-title { text-decoration: underline; }
.dui-expand-title { font-weight: 600; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 430px; }
.dui-chev { display: inline-flex; transition: transform .12s; color: var(--dsw-alias-label-secondary); }
.dui-chev.open { transform: rotate(90deg); }
.dui-session-meta { margin-top: 2px; font-size: 10px; color: var(--dsw-alias-label-secondary); white-space: normal; }
.dui-detail-row td { background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 54%, transparent); padding: 11px 16px 15px; }
.dui-detail { display: grid; gap: 9px; }
.dui-turn-row { display: grid; grid-template-columns: 126px 108px 82px minmax(0, 1fr) 96px; gap: 10px; align-items: center; font-size: 11px; padding: 5px 0; border-top: 1px solid var(--dsw-alias-border-l1); }
.dui-turn-row:first-child { border-top: 0; }
.dui-turn-row .dui-turn-tokens { overflow-wrap: anywhere; color: var(--dsw-alias-label-secondary); }
.dui-empty { padding: 26px 14px; text-align: center; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.dui-empty strong { display: block; color: var(--dsw-alias-label-primary); font-size: 14px; font-weight: 600; margin-bottom: 4px; }
.dui-toggle-card { padding: 0; overflow: hidden; }
.dui-toggle-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; padding: 13px 15px; border: 0; background: transparent; color: inherit; text-align: left; cursor: pointer; }
.dui-toggle-head:hover { background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 65%, transparent); }
.dui-toggle-body { border-top: 1px solid var(--dsw-alias-border-l1); padding: 15px; }
.dui-chart-tools { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
.dui-model-tabs { display: flex; gap: 4px; flex-wrap: wrap; }
.dui-model-tab { height: 26px; padding: 0 9px; background: transparent; border: 1px solid transparent; border-radius: 5px; color: var(--dsw-alias-label-secondary); font-size: 11px; cursor: pointer; }
.dui-model-tab:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dui-model-tab.active { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 28%, transparent); color: var(--dsw-alias-label-primary); }
.dui-chart-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; }
.dui-chart-card { padding: 14px; min-width: 0; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 45%, var(--dsw-alias-bg-layer-1)); }
.dui-chart-label { font-size: 12px; font-weight: 600; }
.dui-chart-value { margin-top: 4px; font-size: 24px; line-height: 30px; font-weight: 650; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.dui-chart-svg { display: block; width: 100%; height: 102px; margin-top: 6px; color: var(--dsw-alias-brand-primary); overflow: visible; }
.dui-chart-axis { display: flex; justify-content: space-between; gap: 8px; margin-top: 3px; color: var(--dsw-alias-label-secondary); font-size: 10px; }
.dui-chart-help { margin-top: 5px; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.4; }
.dui-cost-head-line { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.dui-cost-total { font-size: 24px; font-weight: 650; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.dui-year-nav { display: inline-flex; align-items: center; gap: 3px; }
.dui-year-label { min-width: 64px; text-align: center; font-size: 12px; font-variant-numeric: tabular-nums; }
.dui-heat-scroll { overflow-x: auto; padding: 2px 1px 4px; }
.dui-heat-inline { min-width: max-content; }
.dui-heat-months { display: flex; gap: 3px; height: 16px; margin-left: 23px; font-size: 10px; line-height: 14px; color: var(--dsw-alias-label-secondary); }
.dui-heat-month { width: 12px; flex: 0 0 12px; white-space: nowrap; overflow: visible; }
.dui-heat-body { display: flex; gap: 5px; }
.dui-heat-weekdays { display: grid; grid-template-rows: repeat(7, 12px); gap: 3px; width: 16px; flex: 0 0 16px; color: var(--dsw-alias-label-secondary); font-size: 9px; line-height: 12px; }
.dui-heat-grid { display: flex; gap: 3px; }
.dui-heat-week { display: grid; grid-template-rows: repeat(7, 12px); gap: 3px; }
.dui-heat-cell { width: 12px; height: 12px; border-radius: 2px; border: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 80%, transparent); background: var(--dsw-alias-bg-layer-2); }
.dui-heat-cell.l1 { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, var(--dsw-alias-bg-layer-2)); border-color: transparent; }
.dui-heat-cell.l2 { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 43%, var(--dsw-alias-bg-layer-2)); border-color: transparent; }
.dui-heat-cell.l3 { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 68%, var(--dsw-alias-bg-layer-2)); border-color: transparent; }
.dui-heat-cell.l4 { background: var(--dsw-alias-brand-primary); border-color: transparent; }
.dui-heat-cell.out { opacity: .3; }
.dui-heat-legend { display: flex; align-items: center; justify-content: flex-start; gap: 4px; margin-top: 8px; margin-left: 23px; font-size: 10px; color: var(--dsw-alias-label-secondary); }
.dui-heat-legend .dui-heat-cell { display: inline-block; }
.dui-bars-scroll { overflow-x: auto; padding-top: 5px; }
.dui-bars-inner { display: flex; align-items: stretch; gap: 2px; height: 142px; min-width: 20px; border-bottom: 1px solid var(--dsw-alias-border-l1); padding: 4px 2px 0; }
.dui-bar-col { display: flex; flex-direction: column; justify-content: flex-end; align-items: center; min-width: 4px; height: 100%; }
.dui-bar { display: block; width: 100%; max-width: 28px; min-height: 2px; border-radius: 2px 2px 0 0; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 75%, transparent); }
.dui-bar:hover { background: var(--dsw-alias-brand-primary); }
.dui-bars-axis { display: flex; justify-content: space-between; gap: 8px; margin-top: 4px; font-size: 10px; color: var(--dsw-alias-label-secondary); }
.dui-timeline-months { display: grid; gap: 14px; }
.dui-timeline-month-title { font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-secondary); margin-bottom: 5px; }
.dui-timeline-item { display: grid; grid-template-columns: 76px 12px minmax(0, 1fr) auto; gap: 9px; align-items: start; padding: 6px 0; }
.dui-timeline-date { text-align: right; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.4; font-variant-numeric: tabular-nums; }
.dui-timeline-date strong { display: block; font-weight: 600; color: var(--dsw-alias-label-primary); font-size: 12px; }
.dui-timeline-dot { position: relative; display: flex; justify-content: center; align-self: stretch; }
.dui-timeline-dot::before { content: ''; position: absolute; top: 0; bottom: -12px; width: 1px; background: var(--dsw-alias-border-l2); }
.dui-timeline-item:last-child .dui-timeline-dot::before { bottom: 0; }
.dui-timeline-dot::after { content: ''; position: relative; width: 7px; height: 7px; margin-top: 5px; border-radius: 50%; background: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-1); }
.dui-timeline-main { min-width: 0; }
.dui-timeline-title { font-size: 12px; font-weight: 600; overflow-wrap: anywhere; }
.dui-timeline-meta { font-size: 10px; color: var(--dsw-alias-label-secondary); margin-top: 2px; }
.dui-timeline-cost { text-align: right; font-size: 12px; font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums; }
.dui-timeline-cost small { display: block; font-size: 10px; font-weight: 400; color: var(--dsw-alias-label-secondary); }
.dui-settings { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 30%, var(--dsw-alias-border-l1)); margin-bottom: 16px; padding: 0; overflow: hidden; }
.dui-settings-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 15px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 45%, var(--dsw-alias-bg-layer-1)); border-bottom: 1px solid var(--dsw-alias-border-l1); }
.dui-settings-body { padding: 6px 15px 16px; display: grid; gap: 18px; }
.dui-settings-section { padding-top: 13px; border-top: 1px solid var(--dsw-alias-border-l1); }
.dui-settings-section:first-child { border-top: 0; }
.dui-settings-h { font-size: 13px; font-weight: 650; margin-bottom: 3px; }
.dui-settings-p { font-size: 11px; color: var(--dsw-alias-label-secondary); line-height: 1.55; margin-bottom: 9px; }
.dui-field { display: flex; flex-direction: column; gap: 4px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.dui-input, .dui-select, .dui-textarea { width: 100%; border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); padding: 0 8px; font-size: 12px; }
.dui-input, .dui-select { height: 29px; }
.dui-textarea { min-height: 108px; padding: 7px 8px; resize: vertical; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; line-height: 1.5; }
.dui-check { display: flex; align-items: flex-start; gap: 7px; font-size: 12px; color: var(--dsw-alias-label-primary); cursor: pointer; }
.dui-check input { margin: 3px 0 0; accent-color: var(--dsw-alias-brand-primary); }
.dui-form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 9px; align-items: end; }
.dui-check-grid { display: grid; gap: 7px; margin-top: 8px; }
.dui-price-card { border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; padding: 10px 11px; margin-top: 9px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 38%, var(--dsw-alias-bg-layer-1)); }
.dui-price-top { display: flex; align-items: end; gap: 8px; flex-wrap: wrap; }
.dui-price-model { min-width: 190px; flex: 1 1 190px; }
.dui-rate-grid { display: grid; grid-template-columns: 54px repeat(5, minmax(62px, 1fr)); gap: 6px; align-items: end; margin-top: 8px; }
.dui-rate-head { font-size: 10px; color: var(--dsw-alias-label-secondary); line-height: 1.25; }
.dui-rate-label { font-size: 11px; color: var(--dsw-alias-label-secondary); padding-bottom: 7px; }
.dui-window-row { display: flex; align-items: end; gap: 7px; margin-top: 7px; max-width: 430px; }
.dui-window-row .dui-field { flex: 1; }
.dui-settings-actions { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-top: 2px; }
.dui-settings-foot { padding: 12px 15px; border-top: 1px solid var(--dsw-alias-border-l1); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 40%, var(--dsw-alias-bg-layer-1)); display: flex; justify-content: space-between; gap: 10px; align-items: center; flex-wrap: wrap; }
.dui-notes { margin-top: 20px; padding-top: 13px; border-top: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.65; }
.dui-notes strong { color: var(--dsw-alias-label-primary); font-weight: 600; margin-right: 5px; }
.dui-skeleton { display: grid; gap: 12px; }
.dui-skel-line { height: 16px; border-radius: 5px; background: var(--dsw-alias-bg-layer-2); animation: dui-pulse 1.2s ease-in-out infinite alternate; }
.dui-skel-line.title { width: 210px; height: 30px; margin-bottom: 10px; }
@keyframes dui-pulse { from { opacity: .45; } to { opacity: .9; } }
@media (max-width: 1050px) { .dui-summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .dui-peak-card { grid-template-columns: 1fr; gap: 12px; } }
@media (max-width: 720px) { .dui-inner { padding: 18px 14px 60px; } .dui-chart-grid { grid-template-columns: 1fr; } .dui-rate-grid { grid-template-columns: 48px repeat(5, minmax(52px, 1fr)); } .dui-rate-grid .dui-input { padding: 0 4px; font-size: 11px; } .dui-turn-row { grid-template-columns: 115px 80px 70px minmax(120px, 1fr) 80px; } }
@media (max-width: 520px) { .dui-summary-grid { grid-template-columns: 1fr; } .dui-sub { margin-left: 0; } .dui-expand-title { max-width: 230px; } }

.dui-balance-card { width: auto; flex: 1 1 100%; min-width: 0; margin: 0 8px 8px; padding: 10px 12px 9px; display: flex; flex-direction: column; gap: 5px; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 12px; line-height: 1.4; }
.dui-balance-card button { font-size: 10px; }
.dui-bal-top { display: flex; justify-content: space-between; align-items: center; gap: 4px; }
.dui-bal-name { font-size: 12px; font-weight: 600; letter-spacing: .01em; }
.dui-bal-head-right { display: flex; align-items: center; justify-content: flex-end; gap: 2px; min-width: 0; margin-left: auto; }
.dui-bal-updated { margin-top: 0; flex: 1 1 auto; min-width: 0; text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 10px; color: var(--dsw-alias-label-secondary); }
.dui-bal-gear { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; transition: background .12s, color .12s; }
.dui-bal-gear:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dui-bal-gear:focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 60%, transparent); outline-offset: 1px; }
.dui-bal-amount { font-size: 24px; line-height: 29px; font-weight: 650; letter-spacing: -.025em; font-variant-numeric: tabular-nums; }
.dui-bal-mid { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; font-size: 11px; font-weight: 500; line-height: 1.4; font-variant-numeric: tabular-nums; color: var(--dsw-alias-label-secondary); }
.dui-bal-mid-amount { color: var(--dsw-alias-label-primary); font-weight: 600; white-space: nowrap; }
.dui-progress { height: 4px; overflow: hidden; border-radius: 2px; background: var(--dsw-alias-bg-layer-2); }
.dui-progress > span { display: block; height: 100%; border-radius: 2px; background: var(--dsw-alias-brand-primary); }
.dui-progress.over > span { background: var(--dsw-alias-state-error-primary); }
.dui-bal-note { font-size: 10px; line-height: 1.45; color: var(--dsw-alias-label-secondary); }
.dui-bal-warn { font-size: 10px; line-height: 1.45; color: var(--dsw-alias-state-warn-primary); }
.dui-bal-banner { padding: 5px 7px; border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 28%, var(--dsw-alias-border-l1)); border-radius: 5px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); font-size: 10px; display: flex; justify-content: space-between; gap: 5px; align-items: center; }
.dui-bal-empty { padding: 4px 0 1px; font-size: 11px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.dui-bal-peak { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px; padding-top: 6px; margin-top: 1px; border-top: 1px solid var(--dsw-alias-border-l1); }
.dui-bal-peak .dui-peak-pill { height: 22px; padding: 0 8px; border-radius: 5px; font-size: 11px; font-weight: 650; letter-spacing: .02em; }
.dui-bal-peak-count { margin-left: auto; font-size: 14px; line-height: 1.3; font-weight: 600; letter-spacing: .01em; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; white-space: nowrap; }

.dui-inline-turn-cost { order: 1; display: inline-flex; align-items: center; gap: 4px; min-width: 0; height: calc(28px + var(--dsh-content-font-delta, 0px)); color: var(--dsw-alias-label-tertiary); font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px); line-height: calc(24px + var(--dsh-content-font-delta, 0px)); font-variant-numeric: tabular-nums; white-space: nowrap; }
.dui-inline-turn-label { color: var(--dsw-alias-label-tertiary); }
.dui-inline-turn-amount { color: var(--dsw-alias-label-secondary); font-weight: 600; }
.dui-inline-turn-unpriced { color: var(--dsw-alias-state-warn-primary); font-weight: 600; }
.dui-inline-turn-link { padding: 0; border: 0; background: none; color: var(--dsw-alias-brand-primary); cursor: pointer; font: inherit; }
.dui-inline-turn-link:hover { text-decoration: underline; }
@media (max-width: 720px) { .dui-inline-turn-label { display: none; } }
`

    const ICON_PATHS = {
      refresh: ['M13.2 6.8A5.5 5.5 0 1 0 13.5 10', 'M13.5 2.5v4.2h-4.2'],
      settings: ['M2 4h6.5', 'M11.5 4H14', 'M2 8h2', 'M7 8h7', 'M2 12h6.5', 'M11.5 12H14', 'M10.5 2.2v3.6', 'M6 6.2v3.6', 'M10.5 10.2v3.6'],
      download: ['M8 1.8v7.8', 'M4.8 6.7 8 9.8l3.2-3.1', 'M2.6 13.3h10.8'],
      chevronRight: ['M6 3.4 10.6 8 6 12.6'],
      chevronLeft: ['M10 3.4 5.4 8 10 12.6'],
      chevronDown: ['M3.5 6 8 10.5 12.5 6'],
      plus: ['M8 2.8v10.4', 'M2.8 8h10.4'],
      trash: ['M2.5 4.4h11', 'M6 4.4V2.5h4v1.9', 'M4 4.4l.6 9.2h6.8l.6-9.2', 'M6.6 7v4.2', 'M9.4 7v4.2'],
      check: ['M3 8.4 6.1 11.4 13 4.4'],
      info: ['M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0Z', 'M8 7.2v3.9', 'M8 4.7v.2'],
      clock: ['M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0Z', 'M8 4.4v3.8l2.6 1.5'],
      arrow: ['M3 8h10', 'M9.2 4.2 13 8l-3.8 3.8'],
    }

    function Icon({ name, size = 16 }) {
      return h('svg', {
        className: 'dui-icon', width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.35, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, (ICON_PATHS[name] || []).map((d, index) => h('path', { key: index, d })))
    }

    // Exact artwork from DSH 0.3.0-rc.2's product icon set:
    // IconSettingsOutlineRegular -> settings-outline, regular weight (1px stroke).
    const DSH_SETTINGS_ICON_PATHS = [
      'M8 9.75012C8.9665 9.75012 9.75 8.96662 9.75 8.00012C9.75 7.03362 8.9665 6.25012 8 6.25012C7.0335 6.25012 6.25 7.03362 6.25 8.00012C6.25 8.96662 7.0335 9.75012 8 9.75012Z',
      'M13.0107 7.79377C12.9505 7.89401 12.9205 7.94413 12.9205 7.99951C12.9205 8.0549 12.9505 8.10502 13.0106 8.20528L13.9849 9.83006C14.045 9.93029 14.0751 9.9804 14.0751 10.0358C14.0751 10.0911 14.045 10.1413 13.9849 10.2415L13.0037 11.8777C12.9468 11.9726 12.9184 12.0201 12.8725 12.0461C12.8267 12.072 12.7713 12.072 12.6607 12.072H10.6704C10.5598 12.072 10.5045 12.072 10.4586 12.098C10.4128 12.1239 10.3843 12.1714 10.3274 12.2662L9.33825 13.9142C9.28133 14.009 9.25287 14.0564 9.20703 14.0823C9.16118 14.1083 9.10588 14.1083 8.99529 14.1083H7.00486C6.89426 14.1083 6.83896 14.1083 6.79312 14.0823C6.74727 14.0564 6.71881 14.009 6.6619 13.9142L5.67273 12.2662C5.61581 12.1714 5.58735 12.1239 5.54151 12.098C5.49566 12.072 5.44036 12.072 5.32977 12.072H3.33945C3.2288 12.072 3.17347 12.072 3.12761 12.0461C3.08176 12.0201 3.0533 11.9726 2.9964 11.8777L2.0152 10.2415C1.9551 10.1413 1.92505 10.0911 1.92505 10.0358C1.92505 9.9804 1.9551 9.93029 2.0152 9.83006L2.98951 8.20528C3.04963 8.10502 3.07969 8.0549 3.07969 7.99951C3.07968 7.94413 3.04961 7.89401 2.98946 7.79377L2.01529 6.17011C1.95514 6.06987 1.92507 6.01975 1.92507 5.96437C1.92506 5.90899 1.95512 5.85886 2.01524 5.7586L2.9964 4.1224C3.0533 4.0275 3.08176 3.98005 3.12761 3.95408C3.17347 3.92811 3.2288 3.92811 3.33945 3.92811H5.32977C5.44036 3.92811 5.49566 3.92811 5.54151 3.90216C5.58735 3.87621 5.61581 3.82879 5.67273 3.73397L6.6619 2.08599C6.71881 1.99116 6.74727 1.94375 6.79312 1.9178C6.83896 1.89185 6.89426 1.89185 7.00486 1.89185H8.99529C9.10588 1.89185 9.16118 1.89185 9.20703 1.9178C9.25287 1.94375 9.28133 1.99116 9.33825 2.08599L10.3274 3.73397C10.3843 3.82879 10.4128 3.87621 10.4586 3.90216C10.5045 3.92811 10.5598 3.92811 10.6704 3.92811H12.6607C12.7713 3.92811 12.8267 3.92811 12.8725 3.95408C12.9184 3.98005 12.9468 4.0275 13.0037 4.1224L13.9849 5.7586C14.045 5.85886 14.0751 5.90899 14.0751 5.96437C14.0751 6.01975 14.045 6.06987 13.9849 6.17011L13.0107 7.79377Z',
    ]

    function DshSettingsGlyph({ size = 14 }) {
      return h('svg', {
        width: size, height: size, viewBox: '.5 .5 15 15', fill: 'none',
        strokeWidth: 1, 'aria-hidden': true, className: 'dui-icon',
      }, DSH_SETTINGS_ICON_PATHS.map((d, index) => h('path', {
        key: index, d, stroke: 'currentColor', vectorEffect: 'non-scaling-stroke',
      })))
    }

    // Exact artwork from DSH 0.3.0-rc.2's product icon set:
    // IconDatabaseOutlineRegular -> database-outline, regular weight (16px, 1px stroke).
    // Keep the original path data and non-scaling-stroke behavior so the sidebar
    // entry matches the native chat UsagePill / TurnUsagePanel icon.
    const USAGE_DATABASE_ICON_PATHS = [
      'M13.1967 5.1869C13.7232 4.77378 14.0003 4.30517 14.0001 3.82819C14.0003 3.3512 13.7232 2.88259 13.1967 2.46947C12.6702 2.05635 11.9128 1.71328 11.0006 1.47475C10.0885 1.23621 9.05371 1.11062 8.00039 1.1106C6.94707 1.11057 5.9123 1.23612 5.00009 1.47461C4.08742 1.71301 3.32948 2.05604 2.80249 2.46919C2.2755 2.88235 1.99805 3.35106 1.99805 3.82819C1.99805 4.30531 2.2755 4.77402 2.80249 5.18718C3.32948 5.60033 4.08742 5.94336 5.00009 6.18176C5.9123 6.42025 6.94707 6.5458 8.00039 6.54578C9.05371 6.54575 10.0885 6.42016 11.0006 6.18163C11.9128 5.94309 12.6702 5.60002 13.1967 5.1869Z',
      'M2 3.80371V11.7848',
      'M14 3.80371V11.7848',
      'M2 7.81396C2 8.60524 2.63214 9.36411 3.75736 9.92363C4.88258 10.4832 6.4087 10.7975 8 10.7975C9.5913 10.7975 11.1174 10.4832 12.2426 9.92363C13.3679 9.36411 14 8.60524 14 7.81396',
      'M2 11.7847C2 12.6081 2.63214 13.3977 3.75736 13.98C4.88258 14.5622 6.4087 14.8893 8 14.8893C9.5913 14.8893 11.1174 14.5622 12.2426 13.98C13.3679 13.3977 14 12.6081 14 11.7847',
    ]

    function UsageDatabaseGlyph({ size = 18 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        strokeWidth: 1, 'aria-hidden': true, className: 'dui-icon',
      }, USAGE_DATABASE_ICON_PATHS.map((d, index) => h('path', {
        key: index, d, stroke: 'currentColor', vectorEffect: 'non-scaling-stroke',
      })))
    }

    function balanceCurrency(value, currency) {
      const code = String(currency || 'CNY').toUpperCase()
      const number = Number(value)
      const amount = Math.abs(number).toFixed(2)
      return (number < 0 ? '-' : '') + (code === 'CNY' ? '¥' : code + ' ') + amount
    }

    function monthUsageSummary(snapshot, nowMs) {
      const bounds = monthBounds(nowMs)
      const list = []
      for (const session of snapshot.sessions || []) {
        for (const c of session.contributions || []) {
          if (c.time >= bounds.startMs && c.time <= bounds.endMs) list.push(c)
        }
      }
      return { bounds, summary: summarize(list) }
    }

    function BalancePeakStrip({ store, t, info }) {
      const now = useNow(1000)
      const checkedBoundary = useRef(null)
      const nextChangeAt = info && info.nextChangeAt ? info.nextChangeAt : null
      useEffect(() => {
        if (nextChangeAt && now >= nextChangeAt && checkedBoundary.current !== nextChangeAt) {
          checkedBoundary.current = nextChangeAt
          void store.fetch()
        }
      }, [now, nextChangeAt, store])
      if (!info) return null
      const nextLabel = info.nextIsPeak ? t('peak.nextPeak') : t('peak.nextValley')
      const left = info.nextChangeAt ? Math.max(0, info.nextChangeAt - now) : 0
      const remainingText = countdownText(left)
      return h('div', { className: 'dui-bal-peak', 'aria-label': t('peak.title') },
        h('span', { className: 'dui-peak-pill ' + (info.isPeak ? 'peak' : 'valley') }, info.isPeak ? t('peak.cardPeak') : t('peak.cardValley')),
        info.nextChangeAt
          ? h('span', { className: 'dui-bal-peak-count', title: nextLabel + ' ' + remainingText, 'aria-label': nextLabel + ' ' + remainingText }, remainingText)
          : null)
    }

    function effectiveBudget(snapshot) {
      const manual = snapshot && snapshot.settings ? snapshot.settings.budgetCny : null
      if (typeof manual === 'number' && Number.isFinite(manual) && manual > 0) return { cny: manual, source: 'manual' }
      const data = snapshot && snapshot.balance ? snapshot.balance.data : null
      if (data && String(data.currency || '').toUpperCase() === 'CNY') {
        const total = Number(data.total)
        if (Number.isFinite(total) && total > 0) return { cny: total, source: 'balance' }
      }
      return { cny: null, source: null }
    }

    function BalanceCard({ store, t, wide, onOpenSettings }) {
      const state = useStore(store)
      const now = useNow(15000)
      const snap = state.snapshot
      const isPeak = snap ? snap.peak.isPeak : undefined
      const prevPeak = useRef(undefined)
      const [valleyNotice, setValleyNotice] = useState(false)
      useEffect(() => {
        if (typeof isPeak !== 'boolean') return
        if (prevPeak.current === true && isPeak === false && snap && snap.settings.peak.reminder) {
          setValleyNotice(true)
        }
        prevPeak.current = isPeak
      }, [isPeak, snap && snap.settings.peak.reminder])
      useEffect(() => {
        if (!valleyNotice) return undefined
        const id = setTimeout(() => setValleyNotice(false), 30000)
        return () => clearTimeout(id)
      }, [valleyNotice])
      if (!snap || !snap.settings.ui.showBalanceCard || wide === false) return null
      const balance = snap.balance
      const data = balance.data
      const month = monthUsageSummary(snap, now)
      const budgetInfo = effectiveBudget(snap)
      const budget = budgetInfo.cny
      const costKnown = month.summary.cost !== null
      const used = costKnown ? month.summary.cost : 0
      const pct = budget > 0 && costKnown ? Math.round((used / budget) * 100) : null
      const remaining = budget > 0 && costKnown ? budget - used : null
      const over = remaining !== null && remaining < 0
      const sourceLabel = balance.source === 'apiKey' ? t('balance.source.apiKey') : (balance.source === 'account' ? t('balance.source.account') : '')
      const errorText = balance.lastErrorCode
        ? (t('balance.error.' + balance.lastErrorCode) || t('balance.unknownError'))
        : ''
      const timeText = data ? relativeTime(data.fetchedAt, now, t) : t('time.notYet')
      const style = h('style', null, CSS)
      const amountText = data ? balanceCurrency(data.total, data.currency) : null
      const hasBudget = typeof budget === 'number' && budget > 0
      const cardTitle = t('balance.title')
      const busy = balance.status === 'loading' || balance.status === 'refreshing' || !!balance.refreshing
      const loading = busy && !data
      const unconfigured = balance.status === 'unconfigured' && !data
      const unavailable = balance.status === 'unavailable' && !data
      return h('aside', { className: 'dui-balance-card', 'aria-label': cardTitle },
        style,
        h('div', { className: 'dui-bal-top' },
          h('div', { className: 'dui-bal-name' }, cardTitle),
          h('div', { className: 'dui-bal-head-right' },
            h('div', { className: 'dui-bal-updated', title: sourceLabel || undefined },
              loading
                ? t('balance.loading')
                : (data
                  ? t('balance.updated', { when: timeText }) + (busy ? ' · ' + t('balance.updating') : '')
                  : t('time.notYet'))),
            h('button', {
              type: 'button', className: 'dui-bal-gear', title: t('app.settings'), 'aria-label': t('settings.title'),
              onClick: () => { if (onOpenSettings) onOpenSettings('top') },
            }, h(DshSettingsGlyph, { size: 14 })))),
        loading
          ? h('div', { className: 'dui-bal-empty' }, t('balance.loading'))
          : (data
            ? h(React.Fragment, null,
              h('div', { className: 'dui-bal-amount' }, amountText),
              hasBudget
                ? h(React.Fragment, null,
                  h('div', { className: 'dui-bal-mid', title: budgetInfo.source === 'balance' ? t('stat.budgetFromBalance') : undefined },
                    costKnown
                      ? h(React.Fragment, null,
                        h('span', null, t('balance.budgetUsed', { pct })),
                        h('span', { className: 'dui-bal-mid-amount' },
                          t('balance.budgetAmount', { used: used.toFixed(2), budget: Number(budget).toFixed(2) })))
                      : t('stat.unpriced', { count: month.summary.unpriced })),
                  h('div', { className: 'dui-progress' + (over ? ' over' : '') },
                    h('span', { style: { width: (costKnown ? Math.max(0, Math.min(100, pct)) : 0) + '%' } })))
                : h('div', { className: 'dui-bal-note' },
                  t('balance.noBudget') + (costKnown ? ' · ' + t('balance.monthUsed', { used: used.toFixed(2) }) : '')),
              data.currency === 'CNY' && hasBudget
                ? null
                : (data.granted != null || data.toppedUp != null
                  ? h('div', { className: 'dui-bal-note' },
                    (data.granted != null ? '赠金 ' + balanceCurrency(data.granted, data.currency) + ' · ' : '') +
                    (data.toppedUp != null ? '充值 ' + balanceCurrency(data.toppedUp, data.currency) : ''))
                  : null),
              balance.status === 'stale'
                ? h('div', { className: 'dui-bal-warn' }, t('balance.staleNote') + (errorText ? ' · ' + errorText : '') + ' · ' + t('balance.retryHint'))
                : null,
              balance.status !== 'stale' && errorText
                ? h('div', { className: 'dui-bal-warn' }, errorText + ' · ' + t('balance.retryHint'))
                : null,
              over ? h('div', { className: 'dui-bal-warn' }, t('balance.outOf', { amount: Math.abs(remaining).toFixed(2) })) : null,
              month.summary.unpriced > 0 ? h('div', { className: 'dui-bal-warn' }, t('stat.unpriced', { count: month.summary.unpriced })) : null)
            : h('div', { className: 'dui-bal-empty' },
              h('div', null, unconfigured ? t('balance.noData') : t('balance.noData')),
              h('div', null, unconfigured ? t('balance.noDataHint') : (errorText || t('balance.unknownError'))),
              !unconfigured && (errorText || unavailable) ? h('div', { className: 'dui-bal-note' }, t('balance.retryHint')) : null)),
        h(BalancePeakStrip, { store, t, info: snap.peak }),
        valleyNotice
          ? h('div', { className: 'dui-bal-banner', role: 'status' },
            h('span', null, t('peak.noticeValley')),
            h('button', { type: 'button', className: 'dui-linkbtn', onClick: () => setValleyNotice(false) }, t('peak.dismiss')))
          : null)
    }

    function turnForAssistantMessage(snapshot, messageId, sessionId) {
      if (!snapshot || messageId === undefined || messageId === null) return null
      const wanted = String(messageId)
      for (const session of snapshot.sessions || []) {
        if (sessionId && session.id !== sessionId) continue
        for (const turn of session.turns || []) {
          if (turn.completed && turn.messageId && String(turn.messageId) === wanted) return turn
        }
      }
      return null
    }

    function TurnCostInline({ store, t, messageId, sessionId, openSettings }) {
      const state = useStore(store)
      const snap = state.snapshot
      if (!snap || !snap.settings.ui.showTurnCost) return null
      const summary = turnForAssistantMessage(snap, messageId, sessionId)
      if (!summary || summary.calls === 0) return null
      const unpriced = summary.unpricedCalls || 0
      const priced = summary.pricedCalls || 0
      let content
      if (priced === 0 && unpriced > 0) {
        content = h('span', { className: 'dui-inline-turn-unpriced' }, t('turn.unpriced'))
      } else if (unpriced > 0) {
        content = h('span', { className: 'dui-inline-turn-unpriced' },
          t('turn.partial', { amount: cny(summary.costCny), count: unpriced }))
      } else {
        content = h('span', { className: 'dui-inline-turn-amount' }, cny(summary.costCny))
      }
      return h('span', { className: 'dui-inline-turn-cost', title: t('turn.hint') },
        h('style', null, CSS),
        h('span', { className: 'dui-inline-turn-label' }, t('turn.prefix')),
        content,
        unpriced > 0
          ? h('button', {
            type: 'button', className: 'dui-inline-turn-link', title: t('turn.openSettings'),
            onClick: openSettings,
          }, t('turn.configure'))
          : null)
    }

    function SoundWatcher({ store }) {
      const state = useStore(store)
      const lastTick = useRef(store.get().completionTick)
      useEffect(() => {
        if (state.completionTick <= lastTick.current) return
        lastTick.current = state.completionTick
        const snap = state.snapshot
        if (!snap) return
        const sound = snap.settings.sound
        const whale = snap.whale || {}
        const blockedByWhale = sound.dedupeWithWhale && whale.soundActive && !sound.allowWithWhale
        if (!sound.enabled || blockedByWhale) return
        void playSound(sound.choice, sound.volume)
      }, [state.completionTick])
      return null
    }

    function LineChart({ series, t, label }) {
      const points = series || []
      if (!points.length) return h('div', { className: 'dui-empty' }, t('charts.noData'))
      const max = Math.max(1, ...points.map((point) => Number(point.value) || 0))
      const xOf = (index) => points.length === 1 ? 150 : 6 + (index / (points.length - 1)) * 288
      const yOf = (value) => 90 - ((Number(value) || 0) / max) * 78
      const coordinates = points.map((point, index) => [xOf(index), yOf(point.value)])
      const line = coordinates.map(([x, y], index) => (index === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2)).join(' ')
      const first = coordinates[0]
      const last = coordinates[coordinates.length - 1]
      const area = line + ' L' + last[0].toFixed(2) + ' 92 L' + first[0].toFixed(2) + ' 92 Z'
      const circles = points.length <= 45
        ? points.map((point, index) => h('circle', {
          key: point.day,
          cx: coordinates[index][0], cy: coordinates[index][1], r: 1.9,
          fill: 'currentColor', stroke: 'none',
        }, h('title', null, point.day + ': ' + formatInt(point.value))))
        : null
      return h('div', null,
        h('svg', { className: 'dui-chart-svg', viewBox: '0 0 300 100', preserveAspectRatio: 'none', role: 'img', 'aria-label': label },
          h('path', { d: 'M4 92 H296', stroke: 'var(--dsw-alias-border-l1)', strokeWidth: 1, vectorEffect: 'non-scaling-stroke', fill: 'none' }),
          h('path', { d: area, fill: 'currentColor', fillOpacity: 0.1, stroke: 'none' }),
          h('path', { d: line, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round', strokeLinecap: 'round', vectorEffect: 'non-scaling-stroke' }),
          circles),
        h('div', { className: 'dui-chart-axis' },
          h('span', null, points[0].day),
          h('span', null, points[points.length - 1].day)))
    }

    function BarChart({ series, t, label, formatValue }) {
      const points = series || []
      if (!points.length || !points.some((point) => Number(point.value) > 0)) {
        return h('div', { className: 'dui-empty' }, t('charts.noData'))
      }
      const max = Math.max(1, ...points.map((point) => Number(point.value) || 0))
      const barWidth = points.length <= 1 ? 34 : Math.max(0.3, Math.min(24, 280 / points.length - 0.6))
      const gap = points.length <= 1 ? 0 : Math.max(0.05, (280 - barWidth * points.length) / Math.max(1, points.length - 1))
      const format = formatValue || formatInt
      return h('div', null,
        h('svg', { className: 'dui-chart-svg', viewBox: '0 0 300 100', preserveAspectRatio: 'none', role: 'img', 'aria-label': label },
          h('path', { d: 'M4 92 H296', stroke: 'var(--dsw-alias-border-l1)', strokeWidth: 1, vectorEffect: 'non-scaling-stroke', fill: 'none' }),
          points.map((point, index) => {
            const value = Number(point.value) || 0
            const height = value > 0 ? Math.max(1.5, (value / max) * 78) : 0
            const x = points.length === 1 ? 133 : 6 + index * (barWidth + gap)
            return h('rect', {
              key: point.day, x, y: 92 - height, width: barWidth, height,
              fill: 'currentColor', fillOpacity: value > 0 ? 0.58 : 0.1,
            }, h('title', null, point.day + ': ' + format(value)))
          })),
        h('div', { className: 'dui-chart-axis' },
          h('span', null, points[0].day),
          h('span', null, points[points.length - 1].day)))
    }

    function YearNav({ year, onYear, t }) {
      return h('div', { className: 'dui-year-nav', title: t('cost.rangeHint') },
        h('button', { type: 'button', className: 'dui-icon-btn', title: t('cost.prevYear'), 'aria-label': t('cost.prevYear'), onClick: () => onYear(year - 1) }, h(Icon, { name: 'chevronLeft', size: 14 })),
        h('span', { className: 'dui-year-label' }, t('cost.year', { year })),
        h('button', { type: 'button', className: 'dui-icon-btn', title: t('cost.nextYear'), 'aria-label': t('cost.nextYear'), onClick: () => onYear(year + 1) }, h(Icon, { name: 'chevronRight', size: 14 })))
    }

    function countdownText(ms) {
      const total = Math.max(0, Math.ceil(Number(ms) / 1000))
      const days = Math.floor(total / 86400)
      const hours = Math.floor((total % 86400) / 3600)
      const minutes = Math.floor((total % 3600) / 60)
      const seconds = total % 60
      return (days > 0 ? days + '天 ' : '') + pad2(hours) + ':' + pad2(minutes) + ':' + pad2(seconds)
    }

    function PeakPanel({ store, t, info, settings }) {
      const [now, setNow] = useState(Date.now())
      const [notice, setNotice] = useState(false)
      const prevPeak = useRef(undefined)
      const checkedBoundary = useRef(null)
      useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(id)
      }, [])
      useEffect(() => {
        if (typeof info.isPeak !== 'boolean') return
        if (prevPeak.current === true && info.isPeak === false && settings.peak.reminder) setNotice(true)
        prevPeak.current = info.isPeak
      }, [info.isPeak, settings.peak.reminder])
      useEffect(() => {
        if (!notice) return undefined
        const id = setTimeout(() => setNotice(false), 30000)
        return () => clearTimeout(id)
      }, [notice])
      useEffect(() => {
        if (info.nextChangeAt && now >= info.nextChangeAt && checkedBoundary.current !== info.nextChangeAt) {
          checkedBoundary.current = info.nextChangeAt
          void store.fetch()
        }
      }, [now, info.nextChangeAt, store])
      const left = info.nextChangeAt ? Math.max(0, info.nextChangeAt - now) : 0
      const windows = (settings.peak.windows || []).map(([a, b]) => pad2(a) + ':00–' + pad2(b) + ':00').join('、') || '—'
      const p = shParts(now)
      const hour = p.hour + p.minute / 60 + p.second / 3600
      let currentWindow = null
      for (const [start, end] of settings.peak.windows || []) {
        if (hour >= Number(start) && hour < Number(end)) { currentWindow = [Number(start), Number(end)]; break }
      }
      const dayKind = info.dayKind || 'weekday'
      const showPeakSegments = dayKind === 'weekday'
      return h('section', { className: 'dui-card dui-peak-card', 'aria-label': t('peak.title') },
        h('div', { className: 'dui-peak-main' },
          h('div', { className: 'dui-row-between' },
            h('h2', { className: 'dui-section-title' }, t('peak.title')),
            h('span', { className: 'dui-subtle' }, t('peak.timezone'))),
          h('div', { className: 'dui-peak-top', style: { marginTop: 9 } },
            h('span', { className: 'dui-peak-pill ' + (info.isPeak ? 'peak' : 'valley') }, info.isPeak ? t('peak.peak') : t('peak.valley')),
            h('span', { className: 'dui-subtle' }, dayKind === 'weekend' ? t('peak.weekendDay') : (dayKind === 'holiday' ? t('peak.holidayDay') : t('peak.weekday')))),
          h('div', { style: { marginTop: 4, fontWeight: 600, fontSize: 12 } },
            info.isPeak
              ? t('peak.currentPeak', { window: currentWindow ? pad2(currentWindow[0]) + ':00–' + pad2(currentWindow[1]) + ':00' : windows })
              : t('peak.currentValley')),
          h('div', { className: 'dui-peak-count' },
            h('span', { className: 'dui-subtle', style: { marginRight: 8 } }, t('peak.nextSwitch')),
            countdownText(left)),
          h('div', { className: 'dui-defaults' },
            h('span', null, t('peak.windows', { windows })))),
        h('div', { className: 'dui-peak-side' },
          h('div', { className: 'dui-subtle', style: { marginBottom: 0 } }, t('peak.band')),
          h('div', { className: 'dui-peak-band', role: 'img', 'aria-label': t('peak.band') },
            showPeakSegments
              ? (settings.peak.windows || []).map(([start, end], index) => h('span', {
                key: index, className: 'dui-peak-seg',
                style: { left: (Number(start) / 24 * 100) + '%', width: ((Number(end) - Number(start)) / 24 * 100) + '%' },
              }))
              : null),
          h('div', { className: 'dui-peak-axis' },
            [0, 6, 12, 18, 24].map((hour) => h('span', { key: hour }, pad2(hour) + ':00'))),
          notice
            ? h('div', { className: 'dui-banner info', style: { marginTop: 10 }, role: 'status' },
              h('span', null, t('peak.noticeValley')),
              h('button', { type: 'button', className: 'dui-linkbtn', onClick: () => setNotice(false) }, t('peak.dismiss')))
            : null))
    }

    function ChartsSection({ filtered, range, t }) {
      const [open, setOpen] = useState(false)
      const [choice, setChoice] = useState('')

      const models = useMemo(() => {
        const map = new Map()
        const ensure = (key) => {
          if (!map.has(key)) map.set(key, { key, tokens: 0, requests: 0 })
          return map.get(key)
        }
        for (const session of filtered) {
          for (const c of session.fContrib) {
            const entry = ensure(c.model || '')
            entry.tokens += c.totalTokens || 0
          }
          for (const request of session.fRequests) ensure(request.model || '').requests += 1
          for (const search of session.fSearches) ensure(search.model || '')
        }
        return [...map.values()].sort((a, b) => b.tokens - a.tokens || b.requests - a.requests || a.key.localeCompare(b.key))
      }, [filtered])

      const active = models.some((m) => m.key === choice) ? choice : (models[0] ? models[0].key : null)
      const detail = useMemo(() => {
        if (!open || active === null) return null
        const contributions = []
        const requests = []
        const searches = []
        for (const session of filtered) {
          for (const c of session.fContrib) if ((c.model || '') === active) contributions.push(c)
          for (const r of session.fRequests) if ((r.model || '') === active) requests.push(r)
          for (const s of session.fSearches) if ((s.model || '') === active) searches.push(s)
        }
        const tool = searches.filter((s) => s.kind === 'tool')
        const server = searches.filter((s) => s.kind === 'server')
        return {
          contributions, requests, searches, tool, server,
          requestSeries: buildSeries(requests, range.startMs, range.endMs),
          tokenSeries: buildValueSeries(contributions, range.startMs, range.endMs, (c) => c.totalTokens),
          toolSeries: buildSeries(tool, range.startMs, range.endMs),
          serverSeries: buildSeries(server, range.startMs, range.endMs),
        }
      }, [open, active, filtered, range.startMs, range.endMs])

      const tokenTotal = detail ? detail.contributions.reduce((sum, c) => sum + (c.totalTokens || 0), 0) : 0
      return h('section', { className: 'dui-section' },
        h('div', { className: 'dui-card dui-toggle-card' },
          h('button', {
            type: 'button', className: 'dui-toggle-head', 'aria-expanded': open,
            onClick: () => setOpen((value) => !value),
          },
          h('div', { className: 'dui-row', style: { flex: '1 1 auto', minWidth: 0 } },
            h('span', { className: 'dui-chev' + (open ? ' open' : '') }, h(Icon, { name: 'chevronRight', size: 14 })),
            h('div', null,
              h('div', { className: 'dui-section-title' }, t('charts.title')),
              h('div', { className: 'dui-subtle' }, open ? t('charts.closeHint') : t('charts.hint')))),
          h('span', { className: 'dui-subtle' }, t('charts.count'))),
          open
            ? h('div', { className: 'dui-toggle-body' },
              models.length === 0
                ? h('div', { className: 'dui-empty' }, t('charts.empty'))
                : h(React.Fragment, null,
                  h('div', { className: 'dui-chart-tools' },
                    h('span', { className: 'dui-subtle' }, t('charts.model')),
                    h('div', { className: 'dui-model-tabs', role: 'tablist', 'aria-label': t('charts.model') },
                      models.map((model) => h('button', {
                        key: model.key || '__unknown__', type: 'button', role: 'tab',
                        'aria-selected': model.key === active,
                        className: 'dui-model-tab' + (model.key === active ? ' active' : ''),
                        onClick: () => setChoice(model.key),
                      }, model.key || t('common.unknownModel'))))),
                  h('div', { className: 'dui-chart-grid' },
                    h('div', { className: 'dui-chart-card' },
                      h('div', { className: 'dui-chart-label' }, t('charts.requests')),
                      h('div', { className: 'dui-chart-value' }, formatInt(detail.requests.length)),
                      h(LineChart, { series: detail.requestSeries, t, label: t('charts.requests') }),
                      h('div', { className: 'dui-chart-help' }, t('charts.requestsHint'))),
                    h('div', { className: 'dui-chart-card' },
                      h('div', { className: 'dui-chart-label' }, t('charts.tokens')),
                      h('div', { className: 'dui-chart-value' }, formatInt(tokenTotal)),
                      h(BarChart, { series: detail.tokenSeries, t, label: t('charts.tokens'), formatValue: formatInt }),
                      h('div', { className: 'dui-chart-help' }, t('charts.tokensHint'))),
                    h('div', { className: 'dui-chart-card' },
                      h('div', { className: 'dui-chart-label' }, t('charts.toolSearch')),
                      h('div', { className: 'dui-chart-value' }, formatInt(detail.tool.length)),
                      h(LineChart, { series: detail.toolSeries, t, label: t('charts.toolSearch') }),
                      h('div', { className: 'dui-chart-help' }, t('charts.toolHint'))),
                    h('div', { className: 'dui-chart-card' },
                      h('div', { className: 'dui-chart-label' }, t('charts.serverSearch')),
                      h('div', { className: 'dui-chart-value' }, formatInt(detail.server.length)),
                      h(LineChart, { series: detail.serverSeries, t, label: t('charts.serverSearch') }),
                      h('div', { className: 'dui-chart-help' }, t('charts.serverHint'))))))
            : null))
    }

    function costInline(summary, t) {
      if (summary.unpriced > 0 && summary.priced === 0) return h('span', { className: 'dui-warn' }, t('sessions.unpriced'))
      return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap', justifyContent: 'flex-end' } },
        h('span', null, cny(summary.cost || 0)),
        summary.unpriced > 0 ? h('span', { className: 'dui-badge warn' }, t('sessions.partial')) : null)
    }

    function SessionsTable({ filtered, t, hasHistory }) {
      const [expanded, setExpanded] = useState({})
      const toggle = (id) => setExpanded((old) => Object.assign({}, old, { [id]: !old[id] }))
      const rows = []
      for (const session of filtered) {
        const open = !!expanded[session.id]
        const summary = session.fSummary
        const workspace = session.cwd ? String(session.cwd).split(/[\\/]/).filter(Boolean).slice(-1)[0] || session.cwd : ''
        rows.push(h('tr', { key: session.id },
          h('td', null,
            h('button', { type: 'button', className: 'dui-expand', 'aria-expanded': open, onClick: () => toggle(session.id) },
              h('span', { className: 'dui-chev' + (open ? ' open' : '') }, h(Icon, { name: 'chevronRight', size: 13 })),
              h('span', null,
                h('span', { className: 'dui-expand-title', title: session.title }, session.title),
                h('span', { className: 'dui-session-meta' },
                  session.isSubagent ? h('span', { className: 'dui-badge neutral', style: { marginRight: 6 } }, t('sessions.subagent')) : null,
                  workspace ? t('sessions.workspace', { name: workspace }) + ' · ' : '',
                  shFullDate(session.createdAt || session.latestTime || Date.now()))))),
          h('td', { className: 'num' }, formatInt(session.fRequests.length)),
          h('td', { className: 'num' }, formatInt(summary.tokens)),
          h('td', { className: 'num' }, costInline(summary, t)),
          h('td', { className: 'num', style: { color: 'var(--dsw-alias-label-secondary)', fontSize: 11 } },
            (session.lastTime ? shShortDate(session.lastTime) + ' ' + shTime(session.lastTime) : '—'))))

        if (open) {
          const groups = new Map()
          for (const c of session.fContrib) {
            if (!groups.has(c.turn)) groups.set(c.turn, [])
            groups.get(c.turn).push(c)
          }
          const metadata = new Map((session.turns || []).map((turn) => [turn.turn, turn]))
          const turnGroups = [...groups.entries()].map(([turnNo, list]) => {
            const meta = metadata.get(turnNo) || { turn: turnNo, time: Math.max(...list.map((x) => x.time || 0)), kind: 'unknown' }
            return { turnNo, list, meta, summary: summarize(list) }
          }).sort((a, b) => b.meta.time - a.meta.time)
          rows.push(h('tr', { key: session.id + ':detail', className: 'dui-detail-row' },
            h('td', { colSpan: 5 },
              h('div', { className: 'dui-detail' },
                h('div', { className: 'dui-subtle' },
                  t('sessions.breakdown', {
                    input: formatCompact(summary.input), hit: formatCompact(summary.hit),
                    write: formatCompact(summary.write), out: formatCompact(summary.output),
                  }) +
                  (session.warnings && session.warnings.length ? ' · ' + t('missingUsage', { count: session.warnings.length }) : '')),
                h('div', { className: 'dui-settings-h', style: { margin: 0 } }, t('sessions.turns')),
                turnGroups.length === 0
                  ? h('div', { className: 'dui-subtle' }, t('sessions.noTurns'))
                  : turnGroups.map((group) => h('div', { key: group.turnNo, className: 'dui-turn-row' },
                    h('span', { className: 'dui-subtle' }, shDateTime(group.meta.time)),
                    h('span', null, t('sessions.turn', { turn: group.turnNo })),
                    h('span', null, h('span', { className: 'dui-badge ' + (group.meta.kind === 'completed' ? '' : 'warn') },
                      t('sessions.status.' + group.meta.kind))),
                    h('span', { className: 'dui-turn-tokens' },
                      formatInt(group.list.reduce((sum, c) => sum + (c.totalTokens || 0), 0)) + ' tokens'),
                    h('span', { className: 'num', style: { textAlign: 'right' } }, costInline(group.summary, t))))))))
        }
      }
      return h('section', { className: 'dui-section' },
        h('div', { className: 'dui-section-head' },
          h('div', { className: 'dui-section-title-wrap' },
            h('h2', { className: 'dui-section-title' }, t('sessions.title')),
            h('span', { className: 'dui-subtle' }, t('sessions.count', { count: filtered.length }))),
          h('span', { className: 'dui-subtle' }, t('sessions.foldHint'))),
        filtered.length === 0
          ? h('div', { className: 'dui-card dui-empty' },
            h('strong', null, hasHistory ? t('sessions.empty') : t('app.empty')),
            hasHistory ? null : t('app.emptyHint'))
          : h('div', { className: 'dui-table-wrap' },
            h('table', { className: 'dui-table' },
              h('thead', null, h('tr', null,
                h('th', { scope: 'col' }, t('sessions.col.session')),
                h('th', { scope: 'col', className: 'num' }, t('sessions.col.requests')),
                h('th', { scope: 'col', className: 'num' }, t('sessions.col.tokens')),
                h('th', { scope: 'col', className: 'num' }, t('sessions.col.cost')),
                h('th', { scope: 'col', className: 'num' }, t('sessions.col.last')))),
              h('tbody', null, rows))))
    }

    function yearCalendar(year) {
      const first = Date.UTC(year, 0, 1)
      const start = first - new Date(first).getUTCDay() * DAY_MS
      const last = Date.UTC(year, 11, 31)
      const end = last + (6 - new Date(last).getUTCDay()) * DAY_MS
      const cells = []
      for (let ms = start; ms <= end; ms += DAY_MS) {
        const d = new Date(ms)
        cells.push({
          key: d.toISOString().slice(0, 10), inYear: d.getUTCFullYear() === year,
          month: d.getUTCMonth() + 1, day: d.getUTCDate(),
        })
      }
      const weeks = []
      for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
      return weeks
    }

    function dayUsageMap(contributions) {
      const map = new Map()
      for (const c of contributions) {
        const key = shDayKey(c.time)
        if (!map.has(key)) map.set(key, { cost: 0, tokens: 0, calls: 0, pricedCalls: 0, unpriced: 0 })
        const entry = map.get(key)
        entry.calls += 1
        entry.tokens += c.totalTokens || 0
        if (c.costStatus === 'ok' && typeof c.costCny === 'number') { entry.cost += c.costCny; entry.pricedCalls += 1 }
        else entry.unpriced += 1
      }
      for (const entry of map.values()) entry.cost = roundPrecise(entry.cost)
      return map
    }

    function SpendSection({ filtered, range, year, onYear, t, view, setView }) {
      const contributions = useMemo(() => {
        const list = []
        for (const session of filtered) for (const c of session.fContrib) list.push(c)
        return list
      }, [filtered])
      const days = useMemo(() => dayUsageMap(contributions), [contributions])
      const summary = useMemo(() => summarize(contributions), [contributions])
      const maxCost = useMemo(() => {
        let max = 0
        for (const value of days.values()) if (value.cost > max) max = value.cost
        return max
      }, [days])
      const weeks = useMemo(() => yearCalendar(year), [year])
      const rangeDays = useMemo(() => {
        const out = []
        let cursor = dayStartMs(range.from)
        const end = dayStartMs(range.to) + DAY_MS - 1
        let guard = 0
        while (cursor <= end && guard++ < 800) {
          out.push(shDayKey(cursor))
          cursor += DAY_MS
        }
        return out
      }, [range.from, range.to])
      const hasHeat = weeks.some((week) => week.some((cell) => cell.inYear && days.has(cell.key) && (days.get(cell.key).pricedCalls || 0) > 0))
      const hasPricedBars = rangeDays.some((day) => days.has(day) && (days.get(day).pricedCalls || 0) > 0)
      const noCostMessage = summary.priced === 0 && summary.unpriced > 0
        ? h('div', { className: 'dui-empty' }, h('strong', null, t('sessions.unpriced')), t('settings.priceMissing'))
        : h('div', { className: 'dui-empty' }, t('cost.noData'))
      const maxBar = Math.max(1, ...rangeDays.map((day) => (days.get(day) ? days.get(day).cost : 0)))
      const weekdayLabels = ['', t('cost.weekday.mon'), '', t('cost.weekday.wed'), '', t('cost.weekday.fri'), '']
      const monthLabels = weeks.map((week) => {
        const first = week.find((cell) => cell.inYear && cell.day === 1)
        return first ? t('cost.month', { month: first.month }) : ''
      })
      const totalText = summary.calls === 0
        ? '—'
        : (summary.unpriced > 0 && summary.priced === 0 ? t('sessions.unpriced') : cny(summary.cost || 0))
      return h('section', { className: 'dui-section' },
        h('div', { className: 'dui-section-head' },
          h('div', null,
            h('div', { className: 'dui-cost-head-line' },
              h('h2', { className: 'dui-section-title' }, t('cost.title')),
              h('span', { className: 'dui-cost-total' }, totalText),
              summary.unpriced > 0 ? h('span', { className: 'dui-badge warn' }, t('stat.unpriced', { count: summary.unpriced })) : null),
            h('div', { className: 'dui-subtle', style: { marginTop: 2 } }, t('cost.rangeHint'))),
          h('div', { className: 'dui-row' },
            h(YearNav, { year, onYear, t }),
            h('div', { className: 'dui-seg', role: 'group', 'aria-label': t('cost.title') },
              h('button', { type: 'button', className: 'dui-seg-btn' + (view === 'heat' ? ' active' : ''), 'aria-pressed': view === 'heat', onClick: () => setView('heat') }, t('cost.heatmap')),
              h('button', { type: 'button', className: 'dui-seg-btn' + (view === 'bars' ? ' active' : ''), 'aria-pressed': view === 'bars', onClick: () => setView('bars') }, t('cost.bars'))))),
        h('div', { className: 'dui-card' },
          view === 'heat'
            ? h('div', null,
              h('div', { className: 'dui-heat-scroll' },
                h('div', { className: 'dui-heat-inline' },
                  h('div', { className: 'dui-heat-months' },
                    monthLabels.map((label, index) => h('span', { key: index, className: 'dui-heat-month' }, label))),
                  h('div', { className: 'dui-heat-body' },
                    h('div', { className: 'dui-heat-weekdays' },
                      weekdayLabels.map((label, index) => h('span', { key: index }, label))),
                    h('div', { className: 'dui-heat-grid' },
                      weeks.map((week, weekIndex) => h('div', { key: weekIndex, className: 'dui-heat-week' },
                        week.map((cell, dayIndex) => {
                          if (!cell.inYear) return h('span', { key: dayIndex, className: 'dui-heat-cell', style: { visibility: 'hidden' } })
                          const entry = days.get(cell.key)
                          const cost = entry ? entry.cost : 0
                          const level = cost > 0 ? Math.min(4, 1 + Math.floor((cost / Math.max(maxCost, 1e-9)) * 3.999)) : 0
                          let tip
                          if (entry && entry.calls > 0) {
                            if (entry.pricedCalls === 0) {
                              tip = t('cost.heatTipUnpriced', {
                                date: cell.key, tokens: formatInt(entry.tokens), calls: entry.calls,
                              })
                            } else {
                              tip = t('cost.heatTip', {
                                date: cell.key, cost: cost.toFixed(2), tokens: formatInt(entry.tokens), calls: entry.calls,
                              }) + (entry.unpriced > 0 ? ' · ' + t('cost.unpricedTip', { count: entry.unpriced }) : '')
                            }
                          } else if (dayStartMs(cell.key) >= range.startMs && dayStartMs(cell.key) <= range.endMs) {
                            tip = t('cost.zeroTip', { date: cell.key })
                          } else {
                            tip = cell.key + ' · ' + t('cost.outOfRange')
                          }
                          const inRange = dayStartMs(cell.key) >= range.startMs && dayStartMs(cell.key) <= range.endMs
                          return h('span', { key: dayIndex, className: 'dui-heat-cell l' + level + (inRange ? '' : ' out'), title: tip, 'aria-label': tip })
                        }))))))),
              hasHeat
                ? h('div', { className: 'dui-heat-legend' },
                  h('span', null, t('cost.less')),
                  [0, 1, 2, 3, 4].map((level) => h('span', { key: level, className: 'dui-heat-cell l' + level })),
                  h('span', null, t('cost.more')))
                : noCostMessage)
            : (rangeDays.length === 0 || !hasPricedBars
              ? noCostMessage
              : h('div', null,
                h('div', { className: 'dui-bars-scroll' },
                  h('div', { className: 'dui-bars-inner', style: { minWidth: Math.max(260, rangeDays.length * 7) + 'px' } },
                    rangeDays.map((day) => {
                      const entry = days.get(day)
                      const cost = entry ? entry.cost : 0
                      const height = cost > 0 ? Math.max(2, (cost / maxBar) * 100) : 0
                      const title = entry && entry.calls > 0
                        ? (entry.pricedCalls === 0
                          ? t('cost.heatTipUnpriced', { date: day, tokens: formatInt(entry.tokens), calls: entry.calls })
                          : t('cost.heatTip', { date: day, cost: cost.toFixed(2), tokens: formatInt(entry.tokens), calls: entry.calls }) +
                            (entry.unpriced > 0 ? ' · ' + t('cost.unpricedTip', { count: entry.unpriced }) : ''))
                        : t('cost.zeroTip', { date: day })
                      const width = rangeDays.length > 150 ? 3 : (rangeDays.length > 60 ? 5 : 11)
                      return h('div', { key: day, className: 'dui-bar-col', style: { width: width + 'px', flex: '0 0 ' + width + 'px' } },
                        h('span', { className: 'dui-bar', title, style: { height: height + '%', opacity: cost > 0 ? 1 : 0 } }))
                    })),
                  h('div', { className: 'dui-bars-axis' },
                    h('span', null, range.from), h('span', null, range.to)))))))
    }

    function TimelineSection({ filtered, range, year, onYear, t }) {
      const [open, setOpen] = useState(false)
      const [limit, setLimit] = useState(18)
      const nodes = useMemo(() => {
        const out = []
        for (const session of filtered) {
          const metadata = new Map((session.turns || []).map((turn) => [turn.turn, turn]))
          for (const [turnNo, turn] of metadata.entries()) {
            if (!turn.completed || turn.time < range.startMs || turn.time > range.endMs) continue
            const list = session.fContrib.filter((c) => c.turn === turnNo)
            out.push({
              key: session.id + ':' + turnNo, time: turn.time, sessionTitle: session.title,
              turn: turnNo, isSubagent: session.isSubagent, summary: summarize(list),
            })
          }
        }
        out.sort((a, b) => b.time - a.time)
        return out
      }, [filtered, range.startMs, range.endMs])
      useEffect(() => { setLimit(18) }, [range.startMs, range.endMs, year])
      const shown = nodes.slice(0, limit)
      const groups = []
      const groupIndex = new Map()
      for (const node of shown) {
        const p = shParts(node.time)
        const key = p.year + '-' + pad2(p.month)
        if (!groupIndex.has(key)) {
          const group = { key, year: p.year, month: p.month, nodes: [] }
          groupIndex.set(key, group)
          groups.push(group)
        }
        groupIndex.get(key).nodes.push(node)
      }
      return h('section', { className: 'dui-section' },
        h('div', { className: 'dui-card dui-toggle-card' },
          h('div', { className: 'dui-toggle-head' },
            h('button', {
              type: 'button', className: 'dui-expand', 'aria-expanded': open,
              style: { flex: '1 1 auto', minWidth: 0 },
              onClick: () => setOpen((value) => !value),
            },
            h('span', { className: 'dui-chev' + (open ? ' open' : '') }, h(Icon, { name: 'chevronRight', size: 14 })),
            h('span', null,
              h('span', { className: 'dui-section-title' }, t('timeline.title')),
              h('span', { className: 'dui-subtle', style: { display: 'block' } }, open ? t('timeline.notice') : t('timeline.hint')))),
            h('div', { className: 'dui-row' },
              h(YearNav, { year, onYear, t }),
              h('span', { className: 'dui-badge neutral' }, t('timeline.count', { count: nodes.length })))),
          open
            ? h('div', { className: 'dui-toggle-body' },
              nodes.length === 0
                ? h('div', { className: 'dui-empty' }, t('timeline.empty'))
                : h(React.Fragment, null,
                  h('div', { className: 'dui-timeline-months' },
                    groups.map((group) => h('div', { key: group.key },
                      h('div', { className: 'dui-timeline-month-title' }, group.year + '年' + group.month + '月'),
                      group.nodes.map((node) => h('div', { key: node.key, className: 'dui-timeline-item' },
                        h('div', { className: 'dui-timeline-date' },
                          h('strong', null, pad2(shParts(node.time).month) + '/' + pad2(shParts(node.time).day)),
                          shTime(node.time)),
                        h('div', { className: 'dui-timeline-dot' }),
                        h('div', { className: 'dui-timeline-main' },
                          h('div', { className: 'dui-timeline-title' }, node.sessionTitle),
                          h('div', { className: 'dui-timeline-meta' },
                            t('timeline.turn', { turn: node.turn }) + ' · ' + t('timeline.allDone') +
                            (node.isSubagent ? ' · ' + t('sessions.subagent') : ''))),
                        h('div', { className: 'dui-timeline-cost' },
                          costInline(node.summary, t),
                          h('small', null, formatInt(node.summary.tokens) + ' tokens'))))))),
                  nodes.length > limit
                    ? h('div', { style: { textAlign: 'center', marginTop: 10 } },
                      h('button', { type: 'button', className: 'dui-btn small', onClick: () => setLimit((value) => value + 24) },
                        t('timeline.loadMore', { count: nodes.length - limit })))
                    : null))
            : null))
    }

    function blankRateSet() {
      return { input: 0, cacheRead: 0, cacheWrite: 0, output: 0, reasoning: 0 }
    }

    function newPriceRow(model) {
      return {
        model: model || '', aliases: [],
        offPeak: blankRateSet(), peak: blankRateSet(),
        currency: 'CNY', unit: 'per_million_tokens',
        source: '自定义', sourceUrl: '', readAt: '', note: '',
      }
    }

    const SOUND_LABELS = {
      'cost-default': '每轮消耗（默认）',
      'task-end-a': '任务结束 A',
      'minecraft-exp-orb': 'Minecraft 经验球',
    }

    function SettingsPanel({ snapshot, initial, focusSection, seedModel, t, onSave, onClose }) {
      const [draft, setDraft] = useState(() => {
        const next = clone(initial)
        if (seedModel && !next.prices.some((row) => String(row.model || '').toLowerCase() === String(seedModel).toLowerCase())) {
          next.prices.push(newPriceRow(seedModel))
        }
        return next
      })
      const [holidaysText, setHolidaysText] = useState(() => (initial.peak.holidays || []).join('\n'))
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState('')
      const [previewMsg, setPreviewMsg] = useState('')
      const whale = snapshot.whale || {}
      const unknownModels = useMemo(() => {
        const set = new Set()
        for (const session of snapshot.sessions || []) for (const c of session.contributions || []) {
          if (c.costStatus !== 'ok') set.add(c.model || t('common.unknownModel'))
        }
        return [...set]
      }, [snapshot.sessions, t])

      useEffect(() => {
        if (!focusSection) return
        const id = focusSection === 'top' ? 'dui-settings-panel' : 'dui-settings-' + focusSection
        const timer = setTimeout(() => {
          const element = document.getElementById(id)
          if (element && element.scrollIntoView) element.scrollIntoView({ block: 'start', behavior: 'smooth' })
        }, 70)
        return () => clearTimeout(timer)
      }, [focusSection])

      const patch = (fn) => setDraft((old) => {
        const next = clone(old)
        fn(next)
        return next
      })
      const updatePrice = (index, band, key, raw) => patch((next) => {
        const value = raw === '' ? 0 : Number(raw)
        next.prices[index][band][key] = Number.isFinite(value) ? value : 0
      })
      const addPrice = () => patch((next) => { next.prices.push(newPriceRow('')) })
      const removePrice = (index) => patch((next) => { next.prices.splice(index, 1) })
      const addWindow = () => patch((next) => { next.peak.windows.push([0, 1]) })
      const removeWindow = (index) => patch((next) => { next.peak.windows.splice(index, 1) })
      const updateWindow = (index, edge, raw) => patch((next) => {
        const value = raw === '' ? 0 : Number(raw)
        next.peak.windows[index][edge] = Number.isFinite(value) ? value : 0
      })

      async function save() {
        setError('')
        const next = clone(draft)
        next.peak.holidays = holidaysText.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean)
        if (next.budgetCny !== null && (!Number.isFinite(next.budgetCny) || next.budgetCny <= 0)) {
          setError(t('settings.saveError'))
          return
        }
        if (next.prices.some((row) => !String(row.model || '').trim())) {
          setError(t('settings.saveError'))
          return
        }
        if (next.prices.some((row) => ['offPeak', 'peak'].some((band) => RATE_FIELDS.some((key) => !Number.isFinite(row[band][key]) || row[band][key] < 0)))) {
          setError(t('settings.saveError'))
          return
        }
        if ((next.peak.windows || []).some((pair) => !(pair[0] >= 0 && pair[1] <= 24 && pair[0] < pair[1]))) {
          setError(t('settings.saveError'))
          return
        }
        setSaving(true)
        try {
          await onSave(next)
        } catch {
          setError(t('settings.saveError'))
        } finally {
          setSaving(false)
        }
      }

      async function preview() {
        setPreviewMsg('')
        const ok = await playSound(draft.sound.choice, draft.sound.volume)
        if (!ok) setPreviewMsg(t('settings.soundPreviewFailed'))
      }

      const willStandby = draft.sound.enabled && draft.sound.dedupeWithWhale && whale.soundActive && !draft.sound.allowWithWhale
      const soundNow = !draft.sound.enabled
        ? t('settings.soundOffNow')
        : (willStandby ? t('settings.soundStandby') : t('settings.soundActiveNow'))
      const yes = (value) => value ? t('settings.on') : t('settings.off')
      const whaleStatus = t('settings.whaleStatus', {
        installed: yes(whale.installed), sound: yes(whale.soundActive), bubble: yes(whale.bubbleActive),
      })

      return h('section', { id: 'dui-settings-panel', className: 'dui-card dui-settings', 'aria-label': t('settings.title') },
        h('div', { className: 'dui-settings-top' },
          h('strong', null, t('settings.title')),
          h('div', { className: 'dui-row', style: { justifyContent: 'flex-end' } },
            error ? h('span', { className: 'dui-warn', role: 'alert', style: { fontSize: 11, maxWidth: 360 } }, error) : null,
            h('button', { type: 'button', className: 'dui-btn small primary', onClick: save, disabled: saving }, saving ? t('settings.saving') : t('settings.save')),
            h('button', { type: 'button', className: 'dui-btn small ghost', onClick: onClose },
              h(Icon, { name: 'chevronDown', size: 13 }), t('settings.close')))),
        h('div', { className: 'dui-settings-body' },
          h('div', { id: 'dui-settings-budget', className: 'dui-settings-section' },
            h('h3', { className: 'dui-settings-h' }, t('settings.budgetTitle')),
            h('p', { className: 'dui-settings-p' }, t('settings.budgetHelp')),
            h('label', { className: 'dui-field', style: { maxWidth: 260 } },
              h('span', null, t('settings.budgetTitle')),
              h('input', {
                className: 'dui-input', type: 'number', min: 0, step: 0.01,
                value: draft.budgetCny === null ? '' : draft.budgetCny, placeholder: t('settings.budgetAuto'),
                onChange: (event) => patch((next) => {
                  next.budgetCny = event.target.value === '' ? null : Number(event.target.value)
                }),
              }))),
          h('div', { id: 'dui-settings-pricing', className: 'dui-settings-section' },
            h('h3', { className: 'dui-settings-h' }, t('settings.priceTitle')),
            h('p', { className: 'dui-settings-p' }, t('settings.priceHelp') + ' ' + t('settings.priceSource', { date: '2026-12-15' })),
            unknownModels.length > 0
              ? h('div', { className: 'dui-banner', style: { marginBottom: 8 } },
                h('span', null, t('settings.unknownModels', { models: unknownModels.join('、') })),
                h('span', { className: 'dui-subtle' }, t('settings.priceMissing')))
              : null,
            draft.prices.map((row, index) => h('div', { key: index, className: 'dui-price-card' },
              h('div', { className: 'dui-price-top' },
                h('label', { className: 'dui-field dui-price-model' },
                  h('span', null, t('settings.modelName')),
                  h('input', {
                    className: 'dui-input', type: 'text', value: row.model, placeholder: 'deepseek-flash',
                    onChange: (event) => patch((next) => {
                      next.prices[index].model = event.target.value
                      next.prices[index].aliases = []
                    }),
                  })),
                h('button', { type: 'button', className: 'dui-btn small ghost', onClick: () => removePrice(index) },
                  h(Icon, { name: 'trash', size: 13 }), t('settings.remove'))),
              h('div', { className: 'dui-rate-grid' },
                h('span', null),
                h('span', { className: 'dui-rate-head' }, t('settings.inputMiss')),
                h('span', { className: 'dui-rate-head' }, t('settings.cacheRead')),
                h('span', { className: 'dui-rate-head' }, t('settings.cacheWrite')),
                h('span', { className: 'dui-rate-head' }, t('settings.output')),
                h('span', { className: 'dui-rate-head' }, t('settings.reasoning')),
                ['offPeak', 'peak'].map((band) => h(React.Fragment, { key: band },
                  h('span', { className: 'dui-rate-label' }, band === 'offPeak' ? t('settings.offPeak') : t('settings.peak')),
                  RATE_FIELDS.map((key) => h('input', {
                    key: band + ':' + key, className: 'dui-input', type: 'number', min: 0, step: 'any',
                    value: row[band][key],
                    'aria-label': (row.model || t('common.unknownModel')) + ' ' + (band === 'offPeak' ? t('settings.offPeak') : t('settings.peak')) + ' ' + t('settings.' + (key === 'input' ? 'inputMiss' : key)),
                    onChange: (event) => updatePrice(index, band, key, event.target.value),
                  }))))),
              row.source ? h('div', { className: 'dui-subtle', style: { marginTop: 6, fontSize: 10 } }, row.source + (row.readAt ? ' · ' + row.readAt : '')) : null)),
            h('div', { className: 'dui-row', style: { marginTop: 9 } },
              h('button', { type: 'button', className: 'dui-btn small', onClick: addPrice }, h(Icon, { name: 'plus', size: 13 }), t('settings.addModel')),
              h('span', { className: 'dui-subtle' }, t('settings.priceNote')))),
          h('div', { id: 'dui-settings-peak', className: 'dui-settings-section' },
            h('h3', { className: 'dui-settings-h' }, t('settings.peakTitle')),
            h('p', { className: 'dui-settings-p' }, t('settings.peakWindows')),
            (draft.peak.windows || []).map((pair, index) => h('div', { key: index, className: 'dui-window-row' },
              h('label', { className: 'dui-field' },
                h('span', null, t('settings.start')),
                h('input', {
                  className: 'dui-input', type: 'number', min: 0, max: 24, step: 1, value: pair[0],
                  onChange: (event) => updateWindow(index, 0, event.target.value),
                })),
              h('label', { className: 'dui-field' },
                h('span', null, t('settings.end')),
                h('input', {
                  className: 'dui-input', type: 'number', min: 0, max: 24, step: 1, value: pair[1],
                  onChange: (event) => updateWindow(index, 1, event.target.value),
                })),
              h('button', { type: 'button', className: 'dui-icon-btn', title: t('settings.windowRemove'), 'aria-label': t('settings.windowRemove'), onClick: () => removeWindow(index) },
                h(Icon, { name: 'trash', size: 14 })))),
            h('button', { type: 'button', className: 'dui-btn small', disabled: (draft.peak.windows || []).length >= 8, onClick: addWindow, style: { marginTop: 8 } },
              h(Icon, { name: 'plus', size: 13 }), t('settings.addWindow')),
            h('div', { className: 'dui-check-grid' },
              h('label', { className: 'dui-check' },
                h('input', { type: 'checkbox', checked: !!draft.peak.weekendValley, onChange: (event) => patch((next) => { next.peak.weekendValley = event.target.checked }) }),
                h('span', null, t('settings.weekendValley'))),
              h('label', { className: 'dui-check' },
                h('input', { type: 'checkbox', checked: !!draft.peak.holidayValley, onChange: (event) => patch((next) => { next.peak.holidayValley = event.target.checked }) }),
                h('span', null, t('settings.holidayValley'))),
              h('label', { className: 'dui-check' },
                h('input', { type: 'checkbox', checked: !!draft.peak.reminder, onChange: (event) => patch((next) => { next.peak.reminder = event.target.checked }) }),
                h('span', null, t('settings.reminder')))),
            h('label', { className: 'dui-field', style: { marginTop: 9 } },
              h('span', null, t('settings.holidays')),
              h('textarea', {
                className: 'dui-textarea', value: holidaysText, spellCheck: false,
                onChange: (event) => setHolidaysText(event.target.value),
              }))),
          h('div', { id: 'dui-settings-sound', className: 'dui-settings-section' },
            h('h3', { className: 'dui-settings-h' }, t('settings.soundTitle')),
            h('div', { className: 'dui-check-grid' },
              h('label', { className: 'dui-check' },
                h('input', { type: 'checkbox', checked: !!draft.sound.enabled, onChange: (event) => patch((next) => { next.sound.enabled = event.target.checked }) }),
                h('span', null, t('settings.soundEnable')))),
            h('div', { className: 'dui-form-grid', style: { marginTop: 9 } },
              h('label', { className: 'dui-field' },
                h('span', null, t('settings.soundChoice')),
                h('select', {
                  className: 'dui-select', value: draft.sound.choice,
                  onChange: (event) => patch((next) => { next.sound.choice = event.target.value }),
                }, AUDIO_CHOICES.map((choice) => h('option', { key: choice, value: choice }, SOUND_LABELS[choice])))),
              h('label', { className: 'dui-field' },
                h('span', null, t('settings.volume', { percent: Math.round(draft.sound.volume * 100) })),
                h('input', {
                  type: 'range', min: 0, max: 100, step: 5, value: Math.round(draft.sound.volume * 100),
                  style: { accentColor: 'var(--dsw-alias-brand-primary)' },
                  onChange: (event) => patch((next) => { next.sound.volume = Number(event.target.value) / 100 }),
                })),
              h('button', { type: 'button', className: 'dui-btn', onClick: preview, style: { height: 29 } }, t('settings.preview'))),
            h('div', { className: 'dui-check-grid' },
              h('label', { className: 'dui-check' },
                h('input', { type: 'checkbox', checked: !!draft.sound.dedupeWithWhale, onChange: (event) => patch((next) => { next.sound.dedupeWithWhale = event.target.checked }) }),
                h('span', null, t('settings.dedupe'))),
              h('label', { className: 'dui-check' },
                h('input', { type: 'checkbox', checked: !!draft.sound.allowWithWhale, onChange: (event) => patch((next) => { next.sound.allowWithWhale = event.target.checked }) }),
                h('span', null, t('settings.allowWithWhale')))),
            h('p', { className: 'dui-settings-p', style: { marginTop: 9, marginBottom: 4 } }, whaleStatus),
            h('p', { className: 'dui-settings-p', style: { marginBottom: 4, fontWeight: 600, color: 'var(--dsw-alias-label-primary)' } }, soundNow),
            whale.installed && whale.bubbleActive
              ? h('div', { className: 'dui-banner info', style: { marginBottom: 7 } }, t('settings.bubbleNotice'))
              : null,
            previewMsg ? h('div', { className: 'dui-warn', style: { fontSize: 11, marginBottom: 5 } }, previewMsg) : null,
            h('p', { className: 'dui-settings-p', style: { marginBottom: 0 } }, t('settings.soundScope'))),
          h('div', { id: 'dui-settings-ui', className: 'dui-settings-section' },
            h('h3', { className: 'dui-settings-h' }, t('settings.uiTitle')),
            h('div', { className: 'dui-check-grid' },
              h('label', { className: 'dui-check' },
                h('input', { type: 'checkbox', checked: !!draft.ui.showBalanceCard, onChange: (event) => patch((next) => { next.ui.showBalanceCard = event.target.checked }) }),
                h('span', null, t('settings.showCard'))),
              h('label', { className: 'dui-check' },
                h('input', { type: 'checkbox', checked: !!draft.ui.showTurnCost, onChange: (event) => patch((next) => { next.ui.showTurnCost = event.target.checked }) }),
                h('span', null, t('settings.showTurn')))))),
        h('div', { className: 'dui-settings-foot' },
          h('span', { className: 'dui-subtle' }, t('settings.priceNote')),
          h('div', { className: 'dui-row' },
            h('button', { type: 'button', className: 'dui-btn', onClick: onClose, disabled: saving }, t('settings.cancel')),
            h('button', { type: 'button', className: 'dui-btn primary', onClick: save, disabled: saving }, saving ? t('settings.saving') : t('settings.save')))))
    }

    function findUnknownModel(snapshot) {
      if (!snapshot) return ''
      for (const session of snapshot.sessions || []) for (const c of session.contributions || []) {
        if (c.costStatus !== 'ok') return c.model || ''
      }
      return ''
    }

    function exportCompletedTurns(filtered, range) {
      const nodes = []
      for (const session of filtered) {
        for (const turn of session.turns || []) {
          if (!turn.completed || turn.time < range.startMs || turn.time > range.endMs) continue
          const list = session.fContrib.filter((c) => c.turn === turn.turn)
          const summary = summarize(list)
          nodes.push({
            sessionId: session.id, sessionTitle: session.title, isSubagent: session.isSubagent,
            turn: turn.turn, time: new Date(turn.time).toISOString(), timeShanghai: shDateTime(turn.time),
            tokens: summary.tokens, calls: summary.calls, estimatedCostCny: summary.cost === null ? null : round2(summary.cost),
            costStatus: summary.costStatus,
          })
        }
      }
      return nodes.sort((a, b) => b.time.localeCompare(a.time))
    }

    function UsagePage({ store, t }) {
      const state = useStore(store)
      const snap = state.snapshot
      const now = useNow(15000)
      const [preset, setPreset] = useState('30d')
      const [from, setFrom] = useState(() => shDayKey(Date.now() - 29 * DAY_MS))
      const [to, setTo] = useState(() => shDayKey(Date.now()))
      const [year, setYear] = useState(() => shParts(Date.now()).year)
      const [settingsOpen, setSettingsOpen] = useState(false)
      const [settingsFocus, setSettingsFocus] = useState('top')
      const [settingsSeed, setSettingsSeed] = useState('')
      const [chartsOpen, setChartsOpen] = useState(false)
      const [costView, setCostView] = useState('heat')
      const [flash, setFlash] = useState('')
      const [manualBalance, setManualBalance] = useState(false)

      const range = useMemo(() => resolveRange(preset, from, to, now), [preset, from, to, now])
      const filtered = useMemo(() => snap ? filterSnapshot(snap, range.startMs, range.endMs) : [], [snap, range.startMs, range.endMs])
      const allContrib = useMemo(() => {
        const list = []
        for (const session of filtered) for (const c of session.fContrib) list.push(c)
        return list
      }, [filtered])
      const totals = useMemo(() => summarize(allContrib), [allContrib])
      const requestCount = useMemo(() => filtered.reduce((sum, session) => sum + session.fRequests.length, 0), [filtered])
      const month = useMemo(() => snap ? monthUsageSummary(snap, now) : { bounds: monthBounds(now), summary: summarize([]) }, [snap, now])
      const subagentCount = useMemo(() => filtered.filter((session) => session.isSubagent).length, [filtered])
      const missingUsage = useMemo(() => filtered.reduce((sum, session) => sum + session.fRequests.filter((request) => !request.hasUsage).length, 0), [filtered])
      const unpricedModels = useMemo(() => {
        const found = new Set()
        for (const c of allContrib) if (c.costStatus !== 'ok') found.add(c.model || t('common.unknownModel'))
        return [...found]
      }, [allContrib, t])
      const budgetInfo = effectiveBudget(snap)
      const budget = budgetInfo.cny
      const budgetSource = budgetInfo.source
      const monthHasCost = month.summary.cost !== null
      const monthUnpricedOnly = !monthHasCost && month.summary.unpriced > 0
      const monthUsed = monthHasCost ? month.summary.cost : 0
      const budgetPct = budget ? Math.round((monthUsed / budget) * 100) : null
      const budgetRemaining = budget && monthHasCost ? budget - monthUsed : null

      const openSettingsNow = useCallback((section, model) => {
        setSettingsFocus(section || 'top')
        setSettingsSeed(model || '')
        setSettingsOpen(true)
      }, [])

      useEffect(() => {
        function openFromEvent(event) {
          const section = event && event.detail ? event.detail : 'pricing'
          try { sessionStorage.removeItem(SETTINGS_FLAG) } catch {}
          const latest = store.get().snapshot
          openSettingsNow(section, section === 'pricing' ? findUnknownModel(latest) : '')
        }
        window.addEventListener(SETTINGS_EVENT, openFromEvent)
        let flag = null
        try { flag = sessionStorage.getItem(SETTINGS_FLAG); if (flag) sessionStorage.removeItem(SETTINGS_FLAG) } catch {}
        if (flag) openFromEvent({ detail: flag })
        return () => window.removeEventListener(SETTINGS_EVENT, openFromEvent)
      }, [store, openSettingsNow])

      useEffect(() => {
        if (!flash) return undefined
        const id = setTimeout(() => setFlash(''), 4500)
        return () => clearTimeout(id)
      }, [flash])

      function choosePreset(nextPreset) {
        setPreset(nextPreset)
        if (nextPreset === 'custom') return
        const current = Date.now()
        const today = shDayKey(current)
        const start = nextPreset === 'today' ? today : addDays(today, nextPreset === '7d' ? -6 : -29)
        setFrom(start)
        setTo(today)
        setYear(shParts(current).year)
      }
      function chooseYear(nextYear) {
        const bounded = Math.max(2000, Math.min(2100, Number(nextYear)))
        setYear(bounded)
        setPreset('custom')
        setFrom(bounded + '-01-01')
        setTo(bounded + '-12-31')
      }
      function changeCustomFrom(value) {
        setFrom(value)
        setPreset('custom')
        if (isDateKey(value)) setYear(Number(value.slice(0, 4)))
      }
      function changeCustomTo(value) {
        setTo(value)
        setPreset('custom')
        if (isDateKey(value)) setYear(Number(value.slice(0, 4)))
      }

      async function refreshBalanceNow() {
        if (manualBalance || (snap && snap.balance.refreshing)) return
        setManualBalance(true)
        try { await store.refreshBalance() } catch { setFlash(t('balance.unknownError')) } finally { setManualBalance(false) }
      }

      async function saveSettings(next) {
        await store.saveSettings(next)
        setSettingsOpen(false)
        setFlash(t('settings.saved'))
      }

      function buildExportData() {
        const definitions = {
          session: '会话 = DSH Session；范围内有模型请求才计入会话数；子代理独立计数并标记。',
          completedTask: '任务完成节点 = turn/end 且 reason.kind === "completed"；失败或取消的调用仍计入 token 与成本。',
          tokens: 'inputTokens 仅缓存未命中输入；cacheReadTokens 与 cacheWriteTokens 独立；reasoningTokens 是 outputTokens 的子集，不重复相加；totalTokens = 未命中输入 + 缓存读 + 缓存写 + 输出。',
          cost: '基于真实 usage 和各调用发生时刻的峰谷单价估算；缓存写入按配置（DeepSeek 现行未单列，默认 0）；reasoning 默认与输出同价且只从 output 内拆分一次；非官方账单。未配置单价不按 0 计入。',
          rounding: '汇总使用未舍入的精确成本，最终在总览、会话、轮次与导出聚合值上四舍五入到 2 位小数；逐调用金额也各保留 2 位小数，逐项手动相加可能因舍入与聚合值差 0.01。',
          searchMetrics: 'tool-search = DSH tool/call 且 name=web_search 的次数；server-tool-search = web/deepseek-search-llm-request 事件次数。',
          budget: '月度预算优先使用设置中手动填写的金额；留空时默认跟随最近一次成功余额（CNY），余额刷新时同步变化。',
        }
        const contributionRows = []
        for (const session of filtered) {
          for (const c of session.fContrib) {
            contributionRows.push({
              sessionId: session.id, sessionTitle: session.title, isSubagent: session.isSubagent,
              time: new Date(c.time).toISOString(), timeShanghai: shDateTime(c.time),
              turn: c.turn, step: c.step, seq: c.seq, callKind: c.kind,
              model: c.model, provider: c.provider,
              inputTokens: c.inputTokens, cacheReadTokens: c.cacheReadTokens, cacheWriteTokens: c.cacheWriteTokens,
              outputTokens: c.outputTokens, reasoningTokens: c.reasoningTokens, reasoningReported: c.reasoningReported,
              totalTokens: c.totalTokens,
              estimatedCostCny: c.costStatus === 'ok' ? round2(c.costCny) : null,
              costStatus: c.costStatus, peak: c.pricePeak === true,
            })
          }
        }
        const sessionRows = filtered.map((session) => ({
          sessionId: session.id, title: session.title, isSubagent: session.isSubagent,
          createdAt: session.createdAt ? new Date(session.createdAt).toISOString() : null,
          cwd: session.cwd || '', origin: session.origin || null,
          requests: session.fRequests.length,
          inputTokens: session.fSummary.input, cacheReadTokens: session.fSummary.hit,
          cacheWriteTokens: session.fSummary.write, outputTokens: session.fSummary.output,
          reasoningTokens: session.fSummary.reasoning, totalTokens: session.fSummary.tokens,
          estimatedCostCny: session.fSummary.cost === null ? null : round2(session.fSummary.cost),
          costStatus: session.fSummary.costStatus,
          pricedCalls: session.fSummary.priced, unpricedCalls: session.fSummary.unpriced,
        }))
        const data = {
          schema: 'dsh-usage-info.export.v1',
          generator: 'dsh-usage-info@0.1.0',
          exportedAt: new Date().toISOString(),
          timezone: 'Asia/Shanghai', currency: HOT_MONEY,
          range: { preset, from: range.from, to: range.to, timezone: 'Asia/Shanghai' },
          definitions,
          summary: {
            totalTokens: totals.tokens, requests: requestCount, sessionCount: filtered.filter((session) => session.fRequests.length > 0).length,
            estimatedCostCny: totals.cost === null ? null : round2(totals.cost), costStatus: totals.costStatus,
            pricedCalls: totals.priced, unpricedCalls: totals.unpriced,
            tokenBuckets: { input: totals.input, cacheRead: totals.hit, cacheWrite: totals.write, outputIncludingReasoning: totals.output, reasoningWithinOutput: totals.reasoning },
          },
          monthlyBudget: {
            periodStart: month.bounds.first, periodEnd: month.bounds.last,
            budgetCny: budget, budgetSource, estimatedUsedCny: round2(monthUsed),
            remainingCny: budget ? round2(budgetRemaining) : null,
          },
          pricing: {
            unit: 'CNY per million tokens',
            prices: snap.settings.prices, peak: snap.settings.peak,
            note: 'estimated, not an official invoice',
          },
          sessions: sessionRows,
          contributions: contributionRows,
          completedTurns: exportCompletedTurns(filtered, range),
        }
        const csvHeader = [
          'session_id', 'session_title', 'is_subagent', 'time_shanghai', 'turn', 'step', 'seq',
          'call_kind', 'model', 'provider', 'input_tokens', 'cache_read_tokens', 'cache_write_tokens',
          'output_tokens', 'reasoning_tokens', 'total_tokens', 'cost_cny', 'price_status', 'timezone',
          'currency', 'token_basis', 'cost_basis',
        ]
        const tokenBasis = 'input=uncached; cacheRead/cacheWrite separate; reasoning is inside output; total=sum of disjoint buckets'
        const costBasis = 'estimated CNY from configured rates and event-time peak window; not an official invoice'
        const lines = [csvHeader.map(csvCell).join(',')]
        for (const c of contributionRows) {
          lines.push([
            c.sessionId, c.sessionTitle, c.isSubagent ? 'true' : 'false', c.timeShanghai, c.turn, c.step, c.seq,
            c.callKind, c.model, c.provider, c.inputTokens, c.cacheReadTokens, c.cacheWriteTokens,
            c.outputTokens, c.reasoningTokens, c.totalTokens,
            c.estimatedCostCny === null ? '' : c.estimatedCostCny.toFixed(2), c.costStatus,
            'Asia/Shanghai', HOT_MONEY, tokenBasis, costBasis,
          ].map(csvCell).join(','))
        }
        return { jsonText: JSON.stringify(data, null, 2), csvText: '\uFEFF' + lines.join('\r\n') + '\r\n' }
      }

      function exportData(kind) {
        if (!snap) return
        const data = buildExportData()
        const stamp = shDayKey(Date.now()).replace(/-/g, '') + '-' + pad2(shParts(Date.now()).hour) + pad2(shParts(Date.now()).minute)
        const ok = kind === 'json'
          ? downloadText('dsh-usage-info-' + stamp + '.json', data.jsonText, 'application/json;charset=utf-8')
          : downloadText('dsh-usage-info-' + stamp + '.csv', data.csvText, 'text/csv;charset=utf-8')
        setFlash(ok ? t('app.exported') : t('app.exportFailed'))
      }

      if (!snap) {
        const message = state.error ? t('app.loadError') : t('app.loading')
        return h('div', { className: 'dui-page' },
          h('style', null, CSS),
          h('div', { className: 'dui-inner' },
            h('div', { className: 'dui-header' },
              h('div', null,
                h('div', { className: 'dui-title-wrap' }, h('span', { style: { color: 'var(--dsw-alias-brand-primary)' } }, h(UsageDatabaseGlyph, { size: 28 })), h('h1', { className: 'dui-title' }, t('app.name'))),
                h('p', { className: 'dui-sub' }, t('app.subtitle')))),
            h('div', { className: 'dui-card' },
              state.error
                ? h('div', { className: 'dui-empty' }, h('strong', null, message), h('div', { style: { marginTop: 10 } },
                  h('button', { type: 'button', className: 'dui-btn', onClick: () => { void store.retryIndex() } }, t('app.retry'))))
                : h('div', { className: 'dui-skeleton' },
                  h('div', { className: 'dui-skel-line title' }), h('div', { className: 'dui-skel-line' }), h('div', { className: 'dui-skel-line' }),
                  h('div', { className: 'dui-subtle', style: { marginTop: 6 } }, message)))))
      }

      if (snap.index && snap.index.loading && !snap.index.ready && (!snap.sessions || snap.sessions.length === 0)) {
        return h('div', { className: 'dui-page' },
          h('style', null, CSS),
          h('div', { className: 'dui-inner' },
            h('div', { className: 'dui-header' },
              h('div', null,
                h('div', { className: 'dui-title-wrap' }, h('span', { style: { color: 'var(--dsw-alias-brand-primary)' } }, h(UsageDatabaseGlyph, { size: 28 })), h('h1', { className: 'dui-title' }, t('app.name'))),
                h('p', { className: 'dui-sub' }, t('app.subtitle')))),
            h('div', { className: 'dui-card dui-skeleton' },
              h('div', { className: 'dui-skel-line title' }),
              h('div', { className: 'dui-skel-line' }), h('div', { className: 'dui-skel-line' }),
              h('div', { className: 'dui-subtle', style: { marginTop: 6 } }, t('app.loading')))))
      }

      if (snap.index && snap.index.error && (!snap.sessions || snap.sessions.length === 0)) {
        return h('div', { className: 'dui-page' },
          h('style', null, CSS),
          h('div', { className: 'dui-inner' },
            h('div', { className: 'dui-header' },
              h('div', null,
                h('div', { className: 'dui-title-wrap' }, h('span', { style: { color: 'var(--dsw-alias-brand-primary)' } }, h(UsageDatabaseGlyph, { size: 28 })), h('h1', { className: 'dui-title' }, t('app.name'))),
                h('p', { className: 'dui-sub' }, t('app.subtitle')))),
            h('div', { className: 'dui-card dui-empty' },
              h('strong', null, t('app.loadError')),
              h('button', { type: 'button', className: 'dui-btn', style: { marginTop: 10 }, onClick: () => { void store.retryIndex() } }, t('app.retry')))))
      }

      const costValueText = totals.calls === 0
        ? '—'
        : (totals.unpriced > 0 && totals.priced === 0 ? t('sessions.unpriced') : cny(totals.cost || 0))
      const costSub = totals.calls === 0
        ? t('cost.noData')
        : (totals.unpriced > 0 ? t('stat.costHint') + ' · ' + t('stat.partial', { count: totals.unpriced }) : t('stat.costHint'))
      const budgetValueText = budget ? (monthHasCost ? cny(budgetRemaining) : '—') : t('stat.noBudget')
      const budgetSub = monthUnpricedOnly
        ? t('stat.unpriced', { count: month.summary.unpriced })
        : (budget
          ? t('stat.monthUsedBudget', { used: monthUsed.toFixed(2), budget: budget.toFixed(2) })
            + (budgetSource === 'balance' ? ' · ' + t('stat.budgetFromBalance') : '')
          : t('stat.monthUsedOnly', { used: monthUsed.toFixed(2) }))
      const budgetWarn = budget && monthHasCost && budgetRemaining < 0
        ? t('stat.overBudget', { amount: Math.abs(budgetRemaining).toFixed(2) })
        : (month.summary.unpriced > 0 && !monthUnpricedOnly ? t('stat.partial', { count: month.summary.unpriced }) : null)
      const wallet = snap.settings.ui.showBalanceCard
      const generatedTime = shTime(snap.generatedAt)
      const selectedRangeText = shFullDate(range.startMs) + ' – ' + shFullDate(range.endMs)
      const pill = (key) => preset === key ? 'dui-seg-btn active' : 'dui-seg-btn'

      return h('div', { className: 'dui-page' },
        h('style', null, CSS),
        h('div', { className: 'dui-inner' },
          h('div', { className: 'dui-header' },
            h('div', null,
              h('div', { className: 'dui-title-wrap' },
                h('span', { style: { color: 'var(--dsw-alias-brand-primary)' } }, h(UsageDatabaseGlyph, { size: 28 })),
                h('h1', { className: 'dui-title' }, t('app.name'))),
              h('p', { className: 'dui-sub' }, t('app.subtitle'))),
            h('div', { className: 'dui-toolbar' },
              h('span', { className: 'dui-subtle' }, t('app.generated', { time: generatedTime })),
              h('button', {
                type: 'button', className: 'dui-btn', disabled: manualBalance || snap.balance.refreshing,
                title: t('a11y.refreshBalance'), 'aria-label': t('a11y.refreshBalance'), onClick: refreshBalanceNow,
              }, h(Icon, { name: 'refresh', size: 14 }), snap.balance.refreshing || manualBalance ? t('balance.updating') : t('a11y.refreshBalance')),
              h('button', { type: 'button', className: 'dui-btn', onClick: () => exportData('csv') }, h(Icon, { name: 'download', size: 14 }), t('app.exportCsv')),
              h('button', { type: 'button', className: 'dui-btn', onClick: () => exportData('json') }, h(Icon, { name: 'download', size: 14 }), t('app.exportJson')),
              h('button', { type: 'button', className: 'dui-btn', 'aria-label': t('a11y.openSettings'), onClick: () => openSettingsNow('top', '') }, h(Icon, { name: 'settings', size: 14 }), t('app.settings')))),
          flash ? h('div', { className: 'dui-banner info', role: 'status', style: { marginBottom: 10 } },
            h('span', null, flash),
            h('button', { type: 'button', className: 'dui-linkbtn', onClick: () => setFlash('') }, t('common.close'))) : null,
          state.offline ? h('div', { className: 'dui-banner', role: 'status', style: { marginBottom: 10 } }, t('app.syncOffline')) : null,
          snap.index && snap.index.loading ? h('div', { className: 'dui-banner info', role: 'status', style: { marginBottom: 10 } }, t('app.loading')) : null,
          settingsOpen
            ? h(SettingsPanel, {
              snapshot: snap, initial: snap.settings, focusSection: settingsFocus, seedModel: settingsSeed, t,
              onSave: saveSettings, onClose: () => setSettingsOpen(false),
            })
            : null,
          h('div', { className: 'dui-card dui-filterbar' },
            h('label', null, t('filter.label')),
            h('div', { className: 'dui-seg', role: 'group', 'aria-label': t('filter.label') },
              ['today', '7d', '30d', 'custom'].map((key) => h('button', {
                key, type: 'button', className: pill(key), 'aria-pressed': preset === key,
                onClick: () => choosePreset(key),
              }, key === 'today' ? t('filter.today') : key === '7d' ? t('filter.7d') : key === '30d' ? t('filter.30d') : t('filter.custom')))),
            preset === 'custom'
              ? h(React.Fragment, null,
                h('label', null, t('filter.from')),
                h('input', { className: 'dui-date', type: 'date', value: from, 'aria-label': t('filter.from'), onChange: (event) => changeCustomFrom(event.target.value) }),
                h('label', null, t('filter.to')),
                h('input', { className: 'dui-date', type: 'date', value: to, 'aria-label': t('filter.to'), onChange: (event) => changeCustomTo(event.target.value) }))
              : null,
            h('span', { className: 'dui-subtle', style: { marginLeft: 'auto' } }, selectedRangeText)),
          h('div', { className: 'dui-summary-grid' },
            h('div', { className: 'dui-card dui-stat' },
              h('div', { className: 'dui-stat-label' }, t('stat.tokens')),
              h('div', { className: 'dui-stat-value', title: formatInt(totals.tokens) }, formatInt(totals.tokens)),
              h('div', { className: 'dui-stat-sub' },
                t('stat.breakdown', { input: formatCompact(totals.input), cache: formatCompact(totals.hit + totals.write), output: formatCompact(totals.output) }),
                h('div', null, t('stat.tokensHint')))),
            h('div', { className: 'dui-card dui-stat' },
              h('div', { className: 'dui-stat-label' }, t('stat.sessions')),
              h('div', { className: 'dui-stat-value' }, formatInt(filtered.filter((session) => session.fRequests.length > 0).length)),
              h('div', { className: 'dui-stat-sub' },
                subagentCount > 0 ? t('stat.sessionsSub', { count: subagentCount }) + ' · ' : '',
                t('stat.requests', { count: requestCount }),
                h('div', null, t('stat.sessionsHint')))),
            h('div', { className: 'dui-card dui-stat' },
              h('div', { className: 'dui-stat-label' }, t('stat.cost')),
              h('div', { className: 'dui-stat-value' + (totals.unpriced > 0 && totals.priced === 0 ? ' small' : '') }, costValueText),
              h('div', { className: 'dui-stat-sub' + (totals.unpriced > 0 ? ' dui-warn' : '') }, costSub)),
            h('div', { className: 'dui-card dui-stat' },
              h('div', { className: 'dui-stat-label' },
                h('span', null, t('stat.budgetRemaining')),
                h('button', { type: 'button', className: 'dui-linkbtn', onClick: () => openSettingsNow('budget', '') }, t('stat.setBudget'))),
              h('div', { className: 'dui-stat-value' + (!budget ? ' small' : '') }, budgetValueText),
              h('div', { className: 'dui-stat-sub' + (budget && budgetRemaining < 0 ? ' dui-warn' : '') }, budgetSub),
              budgetWarn ? h('div', { className: 'dui-stat-sub dui-warn' }, budgetWarn) : h('div', { className: 'dui-stat-sub' }, t('stat.budgetHint') + ' · ' + t('stat.daysLeft', { days: month.bounds.daysLeft })))),
          (unpricedModels.length > 0 || missingUsage > 0) ? h('div', { className: 'dui-banners' },
            unpricedModels.length > 0
              ? h('div', { className: 'dui-banner' },
                h('span', null, t('sessions.unpriced') + ': ' + unpricedModels.join('、')),
                h('button', { type: 'button', className: 'dui-linkbtn', onClick: () => openSettingsNow('pricing', unpricedModels[0] || '') }, t('turn.configure')))
              : null,
            missingUsage > 0 ? h('div', { className: 'dui-banner' }, t('missingUsage', { count: missingUsage })) : null)
            : null,
          h('section', { className: 'dui-section' }, h(PeakPanel, { store, t, info: snap.peak, settings: snap.settings })),
          h(SessionsTable, { filtered, t, hasHistory: (snap.sessions || []).length > 0 }),
          h(ChartsSection, { filtered, range, t }),
          h(SpendSection, { filtered, range, year, onYear: chooseYear, t, view: costView, setView: setCostView }),
          h(TimelineSection, { filtered, range, year, onYear: chooseYear, t }),
          h('footer', { className: 'dui-notes' },
            h('strong', null, t('notes.title')),
            h('span', null, t('notes.body')),
            h('div', null, t('timeline.notice') + ' ' + t('cost.rangeHint')))))
    }

    return {
      inject: ['slots', 'locale', 'layout'],
      apply(ctx) {
        const store = createStore()
        const fallbackT = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN_FALLBACK }), 'dsh-usage-info: locale')
        ctx.effect(() => store.start(), 'dsh-usage-info: snapshot polling')
        const withT = (Component) => (props) => h(Component, Object.assign({}, props, { store, t: props.t || fallbackT }))
        const openPageSettings = (section) => {
          openSettingsFromOutside(section || 'pricing')
          try { ctx.layout.selectPanel('usage-info') } catch {}
        }
        const BoundPage = withT(UsagePage)
        const BoundBalance = (props) => h(BalanceCard, Object.assign({}, props, {
          store, t: props.t || fallbackT, onOpenSettings: openPageSettings,
        }))
        const BoundTurn = (props) => h(TurnCostInline, Object.assign({}, props, {
          store, t: props.t || fallbackT,
          openSettings: () => openPageSettings('pricing'),
        }))

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: 'usage-info', order: 20,
          label: () => fallbackT('app.name'), locale: NS,
        }, UsageDatabaseGlyph))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: 'usage-info', locale: NS,
        }, BoundPage))
        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action', id: 'usage-info-balance', order: 20, locale: NS,
        }, BoundBalance))
        ctx.slots.inject('conversation.chat.assistant-actions', () => ctx.slots.register({
          name: 'conversation.chat.assistant-actions', id: 'usage-info-turn-cost', order: 30, locale: NS,
        }, BoundTurn))
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'usage-info-sound-watcher', order: 10000,
        }, (props) => h(SoundWatcher, { store })))
      },
    }
  },
})
