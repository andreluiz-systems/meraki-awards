// Identidade do evento. Para trocar o nome ou o subtítulo, mude só aqui.
export const EVENT_NAME = 'Meraki Awards'
export const EVENT_TAGLINE = 'O sorteio vai começar em um instante'
export const WELCOME = 'Bem-vindos'

export const CHANNEL_NAME = 'meraki-awards'
export const STORAGE_KEY = 'meraki-awards-v1'

export const DEFAULT_OPTIONS = {
  noRepeat: true, // quem já ganhou sai da lista dos próximos sorteios
  sound: true,
  confetti: true,
  suspense: 8, // segundos de animação antes de revelar
}

export const BINGO_DEFAULTS = {
  max: 75, // 75 ou 90 bolas
  letters: false, // mostrar a letra B-I-N-G-O junto do número (só no bingo de 75)
  seconds: 4, // segundos do globo girando antes de a bola sair
}

export const VOTE_STORAGE_KEY = 'meraki-awards-vote-v1'
export const VOTER_STORAGE_KEY = 'meraki-voter-v1'

export const VOTE_DEFAULTS = {
  sound: true, // fanfarra na revelação
  podium: true, // mostrar o 2º e o 3º lugar junto do vencedor
  showVotes: false, // mostrar o número de votos no telão
  seconds: 5, // segundos de suspense antes de revelar o vencedor
}
