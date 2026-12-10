import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/playfair-display/400.css'
import '@fontsource/playfair-display/500.css'
import '@fontsource/playfair-display/600.css'
import '@fontsource/playfair-display/400-italic.css'
import '@fontsource-variable/inter'
import './theme.css'
import './panel.css'
import './screen.css'
import './bingo.css'
import './vote.css'
import Panel from './panel/Panel.jsx'
import Screen from './screen/Screen.jsx'
import VotePage from './vote/VotePage.jsx'

// Duas janelas do mesmo sistema:
//   /           painel do operador
//   /#/telao    tela limpa para o projetor
//   /#/votar    página de votação que o convidado abre no celular
const hash = window.location.hash
const isScreen = hash.startsWith('#/telao')
const isVote = hash.startsWith('#/votar')

createRoot(document.getElementById('root')).render(
  <StrictMode>{isVote ? <VotePage /> : isScreen ? <Screen /> : <Panel />}</StrictMode>,
)
