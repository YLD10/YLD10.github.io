import * as z from 'zod'
import { modal, btn, group, hideAll, toast, confirmChoice } from './ui'
import { i } from './icons'

const MAX_SIZE = 1500000
export function slot<T>(
  name: string,
  title: string,
  schema: z.ZodType<T>,
  initial: () => T,
  summary: (data: T) => string,
) {
  const key = 'sanjing.' + name + '.v1',
    backup = key + '.restore'
  const decoder = z.object({
    game: z.literal(name),
    version: z.literal(1),
    saved: z.int().nonnegative().max(8640000000000000),
    data: schema,
  })
  function decode(raw: string) {
    if (raw.length > MAX_SIZE) return
    try {
      const result = decoder.safeParse(JSON.parse(raw))
      if (result.success) return result.data
    } catch (e) {
      if (!(e instanceof SyntaxError)) throw e
    }
  }
  let available = true,
    conflict = false,
    prior: string | null = null
  function read(k: string) {
    try {
      return localStorage.getItem(k)
    } catch (e) {
      if (!(e instanceof DOMException)) throw e
      available = false
      return null
    }
  }
  prior = read(key)
  const original = prior ? decode(prior) : null
  const state = original?.data ?? initial()
  const serialize = () => JSON.stringify({ game: name, version: 1, saved: Date.now(), data: state })
  const damaged = !!prior && !original
  let snapshot = original ? JSON.stringify(state) : null
  let warning = false
  function notice() {
    if (warning) return
    warning = true
    toast(
      conflict
        ? '另一页面已更新进度，本页停止保存。可先导出再刷新'
        : !available
          ? '浏览器未允许保存，请在离开前导出存档'
          : '原存档无法读取，未覆盖旧记录。请在设置中恢复或导入',
      6400,
    )
  }
  function write() {
    if (!available || conflict || damaged) {
      notice()
      return false
    }
    if (read(key) !== prior) {
      conflict = true
      notice()
      return false
    }
    const data = JSON.stringify(state)
    if (data === snapshot) return true
    const next = serialize()
    try {
      localStorage.setItem(key, next)
      prior = next
      snapshot = data
      return true
    } catch (e) {
      if (!(e instanceof DOMException)) throw e
      available = false
      notice()
      return false
    }
  }
  if (!available || damaged) setTimeout(notice, 350)
  let pending = ''
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'application/json,.json'
  input.onchange = async () => {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (file.size > MAX_SIZE) {
      toast('文件过大，未更改现有存档')
      return
    }
    let contents
    try {
      contents = await file.text()
    } catch (e) {
      if (!(e instanceof DOMException)) throw e
      toast('无法读取这个文件')
      return
    }
    const record = decode(contents)
    if (!record) {
      toast('存档不完整或属于其他游戏')
      return
    }
    pending = JSON.stringify(record)
    confirmChoice(
      '导入存档',
      `${summary(record.data)}<br>将替换本页进度，保留一次撤回机会。${read(backup) ? '上一次备份会被覆盖。' : ''}`,
      'commit-import',
      '确认导入',
    )
  }
  function manage(act: string) {
    switch (act) {
      case 'saves': {
        const hasBackup = !!decode(read(backup) || '')
        const info = conflict
          ? '其他页面的进度已更新。本页仅可导出，刷新可读取最新进度。'
          : !available
            ? '无法写入此浏览器，请导出保管。'
            : damaged
              ? '旧存档无法读取，已停止自动保存。'
              : '进度自动保存在当前浏览器。换设备或清理网站数据前，请先导出。'
        modal(
          '管理存档',
          `<div class="save-card">${i('Save', 26)}<div><b>${title}</b><p>${summary(state)}</p></div></div><p class="prose">${info}</p><section class="prefs">${group('export', '导出当前进度', 'Download', 'pref')}${available && !conflict ? group('import', '从文件导入', 'Upload', 'pref') : btn('reload', '重新载入', 'plain')}${available && !conflict && hasBackup ? group('restore', '恢复上一次备份', 'History', 'pref') : ''}</section>`,
          'compact',
        )
        break
      }
      case 'export': {
        const url = URL.createObjectURL(new Blob([serialize()], { type: 'application/json' }))
        const a = document.createElement('a')
        a.href = url
        a.download = title + '-' + new Date().toISOString().slice(0, 10) + '.json'
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 15000)
        break
      }
      case 'import':
        input.click()
        break
      case 'restore': {
        pending = read(backup) || ''
        const r = decode(pending)
        if (!r) {
          toast('备份不可用')
          break
        }
        confirmChoice('恢复备份', summary(r.data) + '<br>当前进度将与备份互换。', 'restore-now', '确认恢复')
        break
      }
      case 'commit-import':
      case 'restore-now': {
        if (conflict || read(key) !== prior) {
          conflict = true
          notice()
          return
        }
        if (!pending) throw Error('No save selected')
        try {
          if (!damaged || !prior) localStorage.setItem(backup, serialize())
          else localStorage.setItem(key + '.unreadable', prior)
          localStorage.setItem(key, pending)
        } catch (e) {
          if (!(e instanceof DOMException)) throw e
          toast('空间不足，未替换当前进度')
          return
        }
        conflict = true
        warning = true
        hideAll()
        location.reload()
        break
      }
    }
  }
  return { state, write, manage }
}
