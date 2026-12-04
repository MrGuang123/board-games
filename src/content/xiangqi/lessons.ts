import type { PlayScene, XiangqiLesson } from '@/xiangqi/study'
import type { Move, Placement, Side } from '@/xiangqi/types'

function piece(file: number, rank: number, side: Side, kind: Placement['kind']): Placement {
  return { file, rank, side, kind }
}

function to(file: number, rank: number): (move: Move) => boolean {
  return (move) => move.to.file === file && move.to.rank === rank
}

const anyMove: PlayScene['accept'] = () => true

export const XIANGQI_LESSONS: XiangqiLesson[] = [
  {
    id: 'board',
    title: '认识棋盘',
    summary: '选一枚车，沿直线走到空交叉点。',
    scenes: [
      {
        id: 'watch-chariot',
        role: 'watch',
        prompt: '看这枚红车。它沿着直线走到空交叉点，这一着就走完了。',
        success: '看完了。车横着、竖着都能走。',
        pieces: [piece(0, 9, 'red', 'chariot')],
        turn: 'red',
        demo: { from: { file: 0, rank: 9 }, to: { file: 0, rank: 6 } },
      },
      {
        id: 'move-chariot',
        role: 'play',
        prompt: '轮到红方。选中这枚车，沿直线走到一个空交叉点。',
        success: '走对了。这一着结束，就轮到对方。',
        pieces: [piece(0, 9, 'red', 'chariot')],
        turn: 'red',
        hint: { square: { file: 0, rank: 9 }, text: '先点这枚车。', target: { file: 0, rank: 6 } },
        accept: anyMove,
      },
      {
        id: 'move-again',
        role: 'play',
        prompt: '换了一枚车，也换了地方。再自己走一着。',
        success: '换了位置，也会选子、再落到交叉点。',
        pieces: [piece(8, 7, 'red', 'chariot')],
        turn: 'red',
        hint: { square: { file: 8, rank: 7 }, text: '这枚车可以向上走。', target: { file: 8, rank: 4 } },
        accept: anyMove,
      },
    ],
  },
  {
    id: 'pieces',
    title: '棋子怎么走',
    summary: '车、马、炮、兵、相、仕和帅，各走一次。',
    scenes: [
      {
        id: 'watch-horse',
        role: 'watch',
        prompt: '马先走直线一步，再斜一步。旁边那一步是马腿，有子就走不了。',
        success: '向上的马腿被黑卒挡住了。',
        pieces: [piece(1, 9, 'red', 'horse'), piece(1, 8, 'black', 'soldier')],
        turn: 'red',
        demo: { from: { file: 1, rank: 9 }, to: { file: 3, rank: 8 } },
      },
      {
        id: 'play-horse',
        role: 'play',
        prompt: '这条马腿被挡住了。换一个方向，把马走到能去的交叉点。',
        success: '走对了。被挡住的那个方向现在不能走。',
        pieces: [piece(1, 9, 'red', 'horse'), piece(1, 8, 'black', 'soldier')],
        turn: 'red',
        hint: { square: { file: 1, rank: 8 }, text: '这颗卒挡着马腿。', target: { file: 3, rank: 8 } },
        accept: to(3, 8),
      },
      {
        id: 'watch-cannon',
        role: 'watch',
        prompt: '炮走到空处时，中间不能有子。吃子时，要正好隔着一个棋子。',
        success: '中间这枚兵就是炮架。',
        pieces: [
          piece(1, 7, 'red', 'cannon'),
          piece(1, 5, 'red', 'soldier'),
          piece(1, 3, 'black', 'soldier'),
        ],
        turn: 'red',
        demo: { from: { file: 1, rank: 7 }, to: { file: 1, rank: 3 } },
      },
      {
        id: 'play-cannon',
        role: 'play',
        prompt: '选中炮，隔着一个棋子吃掉对面的卒。',
        success: '吃对了。没有正好一个炮架，就不能吃。',
        pieces: [
          piece(7, 7, 'red', 'cannon'),
          piece(7, 4, 'black', 'soldier'),
          piece(7, 2, 'black', 'soldier'),
        ],
        turn: 'red',
        hint: { square: { file: 7, rank: 4 }, text: '隔着这一枚卒。', target: { file: 7, rank: 2 } },
        accept: to(7, 2),
      },
      {
        id: 'play-soldier',
        role: 'play',
        prompt: '兵还没过河，只能向对方底线走一步。',
        success: '过河前不能横走，也不能后退。',
        pieces: [piece(4, 6, 'red', 'soldier')],
        turn: 'red',
        hint: { square: { file: 4, rank: 6 }, text: '向前走一步。', target: { file: 4, rank: 5 } },
        accept: to(4, 5),
      },
      {
        id: 'play-crossed',
        role: 'play',
        prompt: '这枚兵过了河。除了向前，还可以横走一步。',
        success: '过河后可以横走，到底线也一样。',
        pieces: [piece(4, 4, 'red', 'soldier')],
        turn: 'red',
        hint: { square: { file: 4, rank: 4 }, text: '向旁边走一步。', target: { file: 5, rank: 4 } },
        accept: (move) => move.from.rank === move.to.rank,
      },
      {
        id: 'play-elephant',
        role: 'play',
        prompt: '相斜着走两格，不能过河。右边的相眼被挡住了，往另一边走。',
        success: '相眼上有子，这个方向就不能走。',
        pieces: [piece(2, 9, 'red', 'elephant'), piece(3, 8, 'red', 'soldier')],
        turn: 'red',
        hint: { square: { file: 3, rank: 8 }, text: '这枚兵挡住了相眼。', target: { file: 0, rank: 7 } },
        accept: to(0, 7),
      },
      {
        id: 'play-palace',
        role: 'play',
        prompt: '仕在九宫里斜着走一步。帅也只能留在九宫，直着走一步。先走仕。',
        success: '仕走出了斜步。九宫外面不能去。',
        pieces: [piece(3, 9, 'red', 'advisor'), piece(4, 9, 'red', 'general')],
        turn: 'red',
        hint: { square: { file: 3, rank: 9 }, text: '点这枚仕。', target: { file: 4, rank: 8 } },
        accept: (move) => move.from.file === 3,
      },
    ],
  },
  {
    id: 'safety',
    title: '保护将帅',
    summary: '被将军时，移开、挡住或吃掉都可以。',
    scenes: [
      {
        id: 'watch-check',
        role: 'watch',
        prompt: '红车走到将的这一线上，将就被将军了。',
        success: '看出来是哪一枚棋在将军。',
        pieces: [
          piece(5, 9, 'red', 'general'),
          piece(4, 0, 'black', 'general'),
          piece(8, 2, 'red', 'chariot'),
        ],
        turn: 'red',
        demo: { from: { file: 8, rank: 2 }, to: { file: 8, rank: 0 } },
      },
      {
        id: 'escape',
        role: 'play',
        prompt: '黑方被将军了。可以把将挪开，也可以吃掉或挡住那枚车。任何合法的解法都算对。',
        success: '解开了。被将军时，只要走完后自己的将不再被攻击就行。',
        pieces: [
          piece(3, 9, 'red', 'general'),
          piece(4, 0, 'black', 'general'),
          piece(4, 1, 'red', 'chariot'),
        ],
        turn: 'black',
        hint: { square: { file: 4, rank: 0 }, text: '可以挪将，也可以吃掉旁边的车。', target: { file: 4, rank: 1 } },
        accept: anyMove,
      },
      {
        id: 'cannon-check',
        role: 'play',
        prompt: '换了个位置。这门炮隔着一个棋子在将军。挪将、移开炮架，或再加一个挡着的棋子，都可以。',
        success: '炮要正好隔一个子才算将军。架没了，或者架变成两个，这一将就解了。',
        pieces: [
          piece(5, 9, 'red', 'general'),
          piece(4, 0, 'black', 'general'),
          piece(4, 6, 'red', 'cannon'),
          piece(4, 3, 'black', 'chariot'),
          piece(0, 4, 'black', 'cannon'),
        ],
        turn: 'black',
        hint: { square: { file: 4, rank: 3 }, text: '这枚车是炮架，挪开它就能解。', target: { file: 0, rank: 3 } },
        accept: anyMove,
      },
      {
        id: 'face',
        role: 'play',
        prompt: '帅和将在同一条直线上，中间没有棋子，这叫对脸。把帅挪到旁边。',
        success: '对脸也不许。把帅挪开这条线就解开了。',
        pieces: [piece(4, 9, 'red', 'general'), piece(4, 0, 'black', 'general')],
        turn: 'red',
        hint: { square: { file: 4, rank: 9 }, text: '帅向左或向右走一步。', target: { file: 3, rank: 9 } },
        accept: anyMove,
      },
    ],
  },
]
