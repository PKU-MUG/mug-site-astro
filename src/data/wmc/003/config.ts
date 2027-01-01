import { parseWMCCSV, toLeaderboard, type Submission } from '../002/config'

const config = {
    slug: 'wmc-3rd',
    title: 'WMC 3rd',
    groups: ['A', 'B', 'C'],
    slots: { A: 8, B: 16, C: 2 },
    finalized: false,
} as const

export default config
type Group = typeof config.groups[number]

// CSV 按问卷提交先后追加。末曲时间只用于同分排序。
export function rankings(csv: string, finalized: boolean = config.finalized) {
    const latest = new Map<string, Partial<Record<Group, Submission>>>()
    for (const row of parseWMCCSV(csv)) {
        const group = config.groups.find(g => g === row.group)
        const scores = [row.score1, row.score2, row.score3]
        if (!group || !row.qq || !row.id || !row.timeLastTrack ||
            scores.some(s => !Number.isFinite(s) || s < 0 || s > 101)) {
            throw new Error('请检查 WMC 3rd 成绩表中的组别、QQ、ID、时间和单曲成绩')
        }
        const entries = latest.get(row.qq) ?? {}
        if (group === 'C' ? entries.A || entries.B : entries.C) continue
        row.scoreAll = scores.reduce((sum, s) => sum + Math.round(s * 10000), 0) / 10000
        entries[group] = row
        latest.set(row.qq, entries)
    }

    const rows = (group: Group) => Array.from(latest.values())
        .flatMap(entries => entries[group] ?? [])
        .sort((a, b) => b.scoreAll - a.scoreAll ||
            a.timeLastTrack.localeCompare(b.timeLastTrack))
    const a = rows('A')
    const qualified = new Set(a.slice(0, config.slots.A).map(row => row.qq))
    const b = rows('B').filter(row => !finalized || !qualified.has(row.qq))
    return {
        A: toLeaderboard(a, config.slots.A),
        B: toLeaderboard(b, config.slots.B),
        C: toLeaderboard(rows('C'), config.slots.C),
    }
}
