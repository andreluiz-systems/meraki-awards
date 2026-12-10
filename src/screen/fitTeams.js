// Ajusta o quadro de equipes ao espaço real do telão.
// Testa combinações de tamanho de fonte, colunas de equipes e colunas de nomes dentro da equipe,
// da mais legível para a menos legível, e fica com a primeira que cabe sem cortar nada.
// Usa offsetTop/offsetHeight (medidas de layout) para não ser enganado por transformações da animação.

const TEAM_COLUMNS = [3, 4, 5, 6, 8]

// Ordem de preferência: primeiro nomes em 1 coluna (reduzindo a fonte até 0,72),
// depois em 2 colunas (até 0,56) e por último em 3 colunas (até 0,36). Passos de 0,04.
const PLANS = [
  { lists: 1, steps: 8 },
  { lists: 2, steps: 12 },
  { lists: 3, steps: 17 },
]

function fits(box, cards, checkWidth) {
  const height = box.clientHeight
  for (const card of cards) {
    if (card.offsetTop < -1 || card.offsetTop + card.offsetHeight > height + 1) return false
    if (checkWidth && card.scrollWidth > card.clientWidth + 1) return false
  }
  return true
}

export function fitTeams(box) {
  if (!box || !box.isConnected) return
  const cards = [...box.children]
  if (!cards.length) return

  const colOptions = [...new Set(TEAM_COLUMNS.map((c) => Math.min(c, cards.length)))]

  // 1ª rodada: cada nome em uma linha só. 2ª rodada (só se nada coube): permite quebrar nomes longos.
  for (const wrap of [false, true]) {
    if (wrap) box.setAttribute('data-wrap', '')
    else box.removeAttribute('data-wrap')

    for (const plan of PLANS) {
      box.style.setProperty('--lc', String(plan.lists))
      for (let i = 0; i < plan.steps; i++) {
        box.style.setProperty('--ts', (1 - i * 0.04).toFixed(2))
        for (const cols of colOptions) {
          box.style.setProperty('--cols', String(cols))
          if (fits(box, cards, !wrap)) return
        }
      }
    }
  }
  console.warn('[Meraki] As equipes não couberam na tela nem no menor tamanho.')
}
