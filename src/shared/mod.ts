import type { Item, JobDef } from './petState'

export interface ModFile {
  name?: string
  author?: string
  /** 新增或覆盖物品（按 id 合并） */
  items?: Item[]
  jobs?: JobDef[]
  /** 删除内置物品/活动 */
  removeItems?: string[]
  removeJobs?: string[]
  /** 等级描述合并 */
  levels?: { chemistry?: Record<string, { desc?: string; icon?: string }>; normal?: Record<string, { desc?: string; icon?: string }> }
}

export function mergeCatalog(
  base: { items: Item[]; jobs: JobDef[] },
  mod: ModFile
): { items: Item[]; jobs: JobDef[] } {
  const items = [...base.items]
  const jobs = [...base.jobs]
  for (const id of mod.removeItems ?? []) {
    const i = items.findIndex((x) => x.id === id)
    if (i >= 0) items.splice(i, 1)
  }
  for (const id of mod.removeJobs ?? []) {
    const i = jobs.findIndex((x) => x.id === id)
    if (i >= 0) jobs.splice(i, 1)
  }
  for (const it of mod.items ?? []) {
    const i = items.findIndex((x) => x.id === it.id)
    if (i >= 0) items[i] = { ...items[i], ...it }
    else items.push(it)
  }
  for (const j of mod.jobs ?? []) {
    const i = jobs.findIndex((x) => x.id === j.id)
    if (i >= 0) jobs[i] = { ...jobs[i], ...j }
    else jobs.push(j)
  }
  return { items, jobs }
}


/** 轻量 schema 校验：坏 MOD 直接拒绝，不让它污染目录 */
export function validateMod(raw: unknown): { ok: boolean; mod?: ModFile; error?: string } {
  if (!raw || typeof raw !== 'object') return { ok: false, error: '不是 JSON 对象' }
  const m = raw as Record<string, unknown>
  const isStrArr = (v: unknown): boolean => Array.isArray(v) && v.every((x) => typeof x === 'string')
  const isItemArr = (v: unknown): boolean =>
    Array.isArray(v) && v.every((x) => x && typeof x === 'object' && typeof (x as any).id === 'string' && typeof (x as any).name === 'string')
  const isJobArr = (v: unknown): boolean =>
    Array.isArray(v) && v.every((x) => x && typeof x === 'object' && typeof (x as any).id === 'string' && typeof (x as any).name === 'string')

  if (m.items !== undefined && !isItemArr(m.items)) return { ok: false, error: 'items 格式不对（需要 {id,name,...} 数组）' }
  if (m.jobs !== undefined && !isJobArr(m.jobs)) return { ok: false, error: 'jobs 格式不对（需要 {id,name,...} 数组）' }
  if (m.removeItems !== undefined && !isStrArr(m.removeItems)) return { ok: false, error: 'removeItems 需要字符串数组' }
  if (m.removeJobs !== undefined && !isStrArr(m.removeJobs)) return { ok: false, error: 'removeJobs 需要字符串数组' }
  if (m.levels !== undefined && (typeof m.levels !== 'object' || m.levels === null)) return { ok: false, error: 'levels 需要对象' }
  return { ok: true, mod: m as ModFile }
}
