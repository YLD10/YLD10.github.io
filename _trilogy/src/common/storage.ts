import { l } from './locale'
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
        ? l(
            '另一页面已更新进度，本页停止保存。可先导出再刷新',
            'Another tab has a newer save. Export this run before reloading.',
          )
        : !available
          ? l(
              '浏览器未允许保存，请在离开前导出存档',
              'Saving is unavailable. Export your progress before leaving.',
            )
          : l(
              '原存档无法读取，未覆盖旧记录。请在设置中恢复或导入',
              'Your original save is unreadable and hasn’t been overwritten. Restore a backup in Settings.',
            ),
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
      toast(l('文件过大，未更改现有存档', 'File too large. Your save is unchanged.'))
      return
    }
    let contents
    try {
      contents = await file.text()
    } catch (e) {
      if (!(e instanceof DOMException)) throw e
      toast(l('无法读取这个文件', 'Can’t read that file.'))
      return
    }
    const record = decode(contents)
    if (!record) {
      toast(l('存档不完整或属于其他游戏', 'This file is incomplete or belongs to another game.'))
      return
    }
    pending = JSON.stringify(record)
    confirmChoice(
      l('导入存档', 'Import save'),
      `${summary(record.data)}<br>${l('将替换本页进度，保留一次撤回机会。', 'This replaces your current save. You can undo the import once.')}${read(backup) ? l('上一次备份会被覆盖。', ' This will replace your previous backup.') : ''}`,
      'commit-import',
      l('确认导入', 'Import'),
    )
  }
  function manage(act: string) {
    switch (act) {
      case 'saves': {
        const hasBackup = !!decode(read(backup) || '')
        const info = conflict
          ? l(
              '其他页面的进度已更新。本页仅可导出，刷新可读取最新进度。',
              'A newer save exists in another tab. Export this one first, then reload to see your latest progress.',
            )
          : !available
            ? l(
                '无法写入此浏览器，请导出保管。',
                'Saving is unavailable here. Export a copy to keep your progress.',
              )
            : damaged
              ? l(
                  '旧存档无法读取，已停止自动保存。',
                  'Your previous save is unreadable. Autosave is off to protect it.',
                )
              : l(
                  '进度自动保存在当前浏览器。换设备或清理网站数据前，请先导出。',
                  'Progress saves in this browser. Export a copy before switching devices or clearing site data.',
                )
        modal(
          l('管理存档', 'Game saves'),
          `<div class="save-card">${i('Save', 26)}<div><b>${title}</b><p>${summary(state)}</p></div></div><p class="prose">${info}</p><section class="prefs">${group('export', l('导出当前进度', 'Export save'), 'Download', 'pref')}${available && !conflict ? group('import', l('从文件导入', 'Import from file'), 'Upload', 'pref') : btn('reload', l('重新载入', 'Reload'), 'plain')}${available && !conflict && hasBackup ? group('restore', l('恢复上一次备份', 'Restore last backup'), 'History', 'pref') : ''}</section>`,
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
          toast(l('备份不可用', 'Backup unavailable'))
          break
        }
        confirmChoice(
          l('恢复备份', 'Restore backup'),
          summary(r.data) +
            l('<br>当前进度将与备份互换。', '<br>This will swap your current save and your backup.'),
          'restore-now',
          l('确认恢复', 'Restore'),
        )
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
          toast(l('空间不足，未替换当前进度', 'Not enough space. Your current save is unchanged.'))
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
