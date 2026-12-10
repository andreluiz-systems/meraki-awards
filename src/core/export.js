export function download(filename, content, type = 'text/plain') {
  const blob = new Blob([content], { type: `${type};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')

const KIND = { name: 'Nome', number: 'Número', team: 'Equipe' }

export function winnersToTxt(winners) {
  return winners
    .map((w, i) => `${i + 1}. ${w.prize ? `[${w.prize}] ` : ''}${w.label}  (${new Date(w.at).toLocaleTimeString('pt-BR')})`)
    .join('\n')
}

const csvCell = (v) => `"${String(v).replace(/"/g, '""')}"`

export function winnersToCsv(winners) {
  const rows = [['Ordem', 'Tipo', 'Prêmio', 'Resultado', 'Horário']]
  winners.forEach((w, i) =>
    rows.push([i + 1, KIND[w.kind] ?? w.kind, w.prize ?? '', w.label, new Date(w.at).toLocaleString('pt-BR')]),
  )
  // BOM para o Excel abrir acentos corretamente
  return '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n')
}

export const fileStamp = stamp
