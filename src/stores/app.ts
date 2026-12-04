import { create } from 'zustand'

type AppState = {
  title: string
}

export const useApp = create<AppState>(() => ({
  title: '五子棋',
}))
