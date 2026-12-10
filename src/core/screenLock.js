// Trava do telão. Enquanto uma animação de sorteio ou de bola de bingo está rodando,
// nenhum botão pode trocar o que aparece no telão (tela de espera, cronômetro, histórico).
// Sem isso, interromper a animação deixaria o ganhador registrado sem ninguém ver.
import { create } from 'zustand'

export const useScreenLock = create((set) => ({
  locked: false,
  lock: () => set({ locked: true }),
  unlock: () => set({ locked: false }),
}))

export const isScreenLocked = () => useScreenLock.getState().locked
