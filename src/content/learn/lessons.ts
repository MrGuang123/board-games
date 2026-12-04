import type { Lesson, Scene, StudentStep, WhiteStep } from '@/learn/types'

function student(
  points: readonly string[],
  line: string,
  doing: string,
  why: string,
  watch: string,
  hint: string,
  after: string,
  options: Pick<StudentStep, 'goal' | 'showPoints' | 'critical'> = {},
): StudentStep {
  return { kind: 'student', accept: { kind: 'fixed', points, line }, doing, why, watch, hint, after, ...options }
}

function white(point: string, why: string, watch: string): WhiteStep {
  return { kind: 'white', reply: { kind: 'fixed', point }, why, watch }
}

function scene(id: string, title: string, setup: readonly string[], steps: Scene['steps']): Scene {
  return { id, title, setup, steps }
}

function position(id: string, title: string, black: string[], white: string[], steps: Scene['steps'], independent = false): Scene {
  return { id, title, setup: [], position: { black, white, next: 'black' }, steps, independent }
}

const connectFiveDoing = '把空着的那一格补上，连成五颗。'
const blockFourDoing = '白棋有四颗，只剩一个空位。'
const blockDiagonalDoing = '斜线也要一颗颗数。'

const liveFourSteps: Scene['steps'] = [
  student(['E8', 'I8'], 'E8', '让四颗黑棋连在一起，两端都留空。', '这叫活四，对手只能堵一头。', '', '看看三颗黑棋的两头，哪边接一颗会留出两个空位？', '做成活四了，看看白棋会挡哪一头。'),
  {
    kind: 'white',
    reply: { kind: 'branch', choices: [{ student: 'E8', point: 'D8' }, { student: 'I8', point: 'J8' }] },
    why: '白棋只能堵住一头。',
    watch: '',
  },
  {
    kind: 'student',
    accept: { kind: 'branch', choices: [
      { white: 'D8', points: ['I8'], line: 'I8', hint: '找四颗黑棋还空着的一头。' },
      { white: 'J8', points: ['E8'], line: 'E8', hint: '找四颗黑棋还空着的一头。' },
    ] },
    doing: '补上另一头。', why: '五颗连在一起。', watch: '', hint: '',
    after: '白棋堵一头，你走另一头，连成五颗。', goal: 'win',
  },
]

export const LESSONS: readonly Lesson[] = [
  {
    id: 'first-move', stage: '入门', title: '点哪里', summary: '在两条线交叉的地方放棋子',
    scenes: [
      scene('first', '放下一颗棋', [], [
        student(['H8'], 'H8', '点亮圈，放一颗黑棋。', '', '', '找棋盘正中间的亮圈。', '棋子下在线和线交叉的地方。', { showPoints: true }),
      ]),
      position('empty', '找空交叉点', ['H8'], ['I8'], [
        student(['G8'], 'G8', '试试点已有的黑棋，再选一个空交叉点。', '', '', '只有空着的交叉点能放新棋子。', '放好了。每个交叉点只放一颗棋子。', { goal: 'empty' }),
      ]),
    ],
  },
  {
    id: 'take-turns', stage: '入门', title: '谁先下', summary: '黑棋先下，黑白轮流',
    scenes: [
      scene('turns', '轮到谁', [], [
        student(['H8'], 'H8', '黑棋先下。点亮圈下第一颗。', '', '', '找棋盘最中间。', '黑棋下了一颗。现在轮到白棋。', { showPoints: true }),
        white('I8', '白棋也只下一颗。', ''),
        student(['G8'], 'G8', '又轮到你了。找一个空交叉点下黑棋。', '', '', '找一个还没放棋子的交叉点。', '你一颗，我一颗。两边轮流下。', { goal: 'empty' }),
      ]),
    ],
  },
  {
    id: 'connect-five',
    stage: '入门',
    title: '五个连在一起',
    summary: '横、竖、两条斜线，连成五颗就赢',
    scenes: [
      position('row', '横着', ['D8', 'E8', 'F8', 'G8'], [], [
        student(
          ['C8', 'H8'],
          'H8',
          connectFiveDoing,
          '横着五颗连在一起就赢了',
          '先数自己已经连着的子',
          '沿着这排黑棋往两头看。',
          '五颗连上了，这步你赢',
          { goal: 'win' },
        ),
      ]),
      position('column', '竖着', ['H4', 'H5', 'H6', 'H7'], [], [
        student(
          ['H3', 'H8'],
          'H8',
          connectFiveDoing,
          '竖着连成五颗也算赢',
          '换个方向也要会数',
          '从上往下数，看看这列的两头。',
          '竖着也是五颗',
          { goal: 'win' },
        ),
      ]),
      position('diag', '一条斜线', ['D4', 'E5', 'F6', 'G7'], [], [
        student(
          ['C3', 'H8'],
          'H8',
          connectFiveDoing,
          '斜着连成五颗同样算赢',
          '用眼睛沿斜线一颗颗数',
          '沿着黑棋的斜线，数到两头。',
          '斜着也赢',
          { goal: 'win' },
        ),
      ]),
      position('diag-alt', '另一条斜线', ['H4', 'G5', 'F6', 'E7'], [], [
        student(
          ['D8', 'I3'],
          'D8',
          connectFiveDoing,
          '两条斜线都算',
          '不要只找横和竖',
          '从一颗黑棋沿着斜线数下去。',
          '横、竖、两条斜线都能赢',
          { goal: 'win' },
        ),
      ]),
      position('long-line', '连得更长', ['F8', 'G8', 'H8', 'J8', 'K8'], [], [
        student(['I8'], 'I8', '填上两段黑棋之间的空位。', '', '', '找这一排中间断开的地方。', '六颗连在一起也赢。棋盘下满还没人连五，就算和棋。', { goal: 'win' }),
      ], true),
    ],
  },
  {
    id: 'block-four',
    stage: '入门',
    title: '对方有四颗',
    summary: '对方只差一颗时，先挡',
    scenes: [
      position('row', '横着', ['C8'], ['D8', 'E8', 'F8', 'G8'], [
        student(
          ['H8'],
          'H8',
          blockFourDoing,
          '你不下在这里，白棋下一步就赢',
          '下自己的棋之前，先看对方是不是已经有四颗',
          '找白棋这排还空着的一头。',
          '挡住了。对方差一颗的时候，必须先挡',
          { goal: 'block' },
        ),
      ]),
      position('column', '竖着', ['H3'], ['H4', 'H5', 'H6', 'H7'], [
        student(
          ['H8'],
          'H8',
          blockFourDoing,
          '竖着也一样，只剩 H8',
          '横着会挡了，竖着也要看',
          '沿着这一列白棋找空位。',
          '竖着的四也挡住了',
          { goal: 'block' },
        ),
      ]),
      position('win-first', '先找自己的胜点', ['C9', 'D9', 'E9', 'F9', 'D4'], ['E4', 'F4', 'G4', 'H4'], [
        student(['B9', 'G9'], 'G9', '双方都差一颗。你能用这一步直接赢吗？', '', '', '先看看哪一排是你的黑棋。', '你先连成五颗，这局就结束了。', { goal: 'win' }),
      ]),
      position('new-spot', '换个地方', ['H4', 'K11', 'J11'], ['H5', 'H6', 'H7', 'H8'], [
        student(['H9'], 'H9', '找出你此刻最需要下的一颗棋。', '', '', '找白棋连着最多的方向，数一数。', '挡住了白棋的胜点，自己的棋可以下一回合再走。', { goal: 'block' }),
      ], true),
    ],
  },
  {
    id: 'block-diagonal',
    stage: '入门',
    title: '斜着的四颗',
    summary: '斜线也要一颗颗数',
    scenes: [
      position('diag', '一条斜线', ['C3'], ['D4', 'E5', 'F6', 'G7'], [
        student(
          ['H8'],
          'H8',
          blockDiagonalDoing,
          '白棋斜着已经四颗，只剩 H8',
          '用手指在屏幕上沿斜线点着数',
          '沿白棋的斜线数到空着的一头。',
          '斜着的四挡住了',
          { goal: 'block' },
        ),
      ]),
      position('diag-alt', '另一条斜线', ['I3'], ['H4', 'G5', 'F6', 'E7'], [
        student(
          ['D8'],
          'D8',
          blockDiagonalDoing,
          '另一条斜线也一样',
          '两条斜线都要看',
          '沿另一条斜线看看哪个方向还能接上白棋。',
          '两条斜线都会挡了',
          { goal: 'block' },
        ),
      ]),
    ],
  },
  {
    id: 'live-four',
    stage: '进阶',
    title: '两边都能赢',
    summary: '做成活四，再走另一边',
    scenes: [
      position('main', '两边都能赢', ['F8', 'G8', 'H8'], [], liveFourSteps),
    ],
  },
  {
    id: 'live-three',
    stage: '进阶',
    title: '两边都空的三',
    summary: '自己会做活三，也要挡住对方的活三',
    scenes: [
      scene('make', '做成活三', ['G8', 'A1', 'H8', 'O1', 'I8', 'A15'], [
        student(
          ['F8', 'J8'],
          'F8',
          '你有三颗连着，两边都空。再走一颗，让它变成两边都能赢的四',
          '紧挨着三颗下，才会变成活四',
          'F8 和 J8 都可以，更远的 E8、K8 不行',
          '贴着三颗棋的两头看，别选隔了一格的点。',
          '做成活四了。对方下一手只能挡一头',
        ),
      ]),
      scene('block', '挡住活三', ['A1', 'G8', 'O1', 'H8', 'A15', 'I8'], [
        student(
          ['F8', 'J8'],
          'F8',
          '换成白棋有这种三，你要先挡住',
          '白棋如果下在 F8 或 J8，就会变成活四',
          '挡紧挨着三颗的空位。下在 E8 或 K8 太远，白棋还能再连成四',
          '找贴着白棋的空位，挡住它长成四颗。',
          '挡住了。这种两边都空的三叫活三，看见就要处理',
        ),
      ]),
    ],
  },
  {
    id: 'sleep-three',
    stage: '进阶',
    title: '一头被堵住的三',
    summary: '先走自己两边都空的三',
    scenes: [
      scene('main', '先走自己的', ['D8', 'E8', 'G5', 'F8', 'H5', 'G8', 'I5', 'O15'], [
        student(
          ['F5', 'J5'],
          'F5',
          '白棋有三颗，但左边已经被你堵住。你自己横着也有三颗，两边都空',
          '一头被堵住的三，还要再走一步才变成必须挡的四。你的三两边都空，先走自己的',
          '先分清两边都空，还是一头已经被堵。不要去挡 H8',
          '黑棋的两头都空着，接着这一排下。',
          '你做成了活四。白棋的那个三可以晚一点再管',
        ),
      ]),
    ],
  },
  {
    id: 'two-threats',
    stage: '提高',
    title: '两个地方',
    summary: '一步做出两个必须处理的棋',
    scenes: [
      scene('main', '两个地方', ['E8', 'D8', 'F8', 'A1', 'G8', 'O1', 'H6', 'A15', 'H7', 'O15'], [
        student(
          ['H8'],
          'H8',
          '看横竖交叉的地方',
          'H8 横着连成必须挡的四，竖着又连成两边都空的三',
          '看交叉的地方，不要只看一条线',
          '找能把两条黑棋线同时接起来的交叉点。',
          '横着要挡，竖着的三还在',
        ),
        white('I8', '白棋只能下在 I8，不然你下一步就赢', '竖着的三还在'),
        student(
          ['H9', 'H5'],
          'H9',
          '竖着再连一颗',
          '白棋刚才用掉了唯一的一步，竖着来不及了',
          'H9 和 H5 都可以',
          '横着已经被挡，看看竖着还能怎么接。',
          '白棋刚才用掉了唯一的一步，竖着来不及了',
        ),
        {
          kind: 'white',
          reply: {
            kind: 'branch',
            choices: [
              { student: 'H9', point: 'H5' },
              { student: 'H5', point: 'H4' },
            ],
          },
          why: '白棋堵住活四的一头',
          watch: '还有另一头',
        },
        {
          kind: 'student',
          accept: {
            kind: 'branch',
            choices: [
              { white: 'H5', points: ['H10'], line: 'H10', hint: '找白棋还没挡住的一头。' },
              { white: 'H4', points: ['H9'], line: 'H9', hint: '找白棋还没挡住的一头。' },
            ],
          },
          doing: '走另一头',
          why: '另一头连成五颗',
          watch: '对方堵住一个点，就走另一个点',
          hint: '下在另一头',
          after: '一步做出两个必须处理的棋，对方就忙不过来。',
        },
      ]),
    ],
  },
  {
    id: 'opening',
    stage: '提高',
    title: '从中间开始',
    summary: '下在中间，子要连着，一直走到赢',
    scenes: [
      scene('main', '从中间开始', [], [
        student(
          ['H8'],
          'H8',
          '跟着示范走。第一手下在最中间的星位。',
          '正中心，四个方向都能长',
          '不要下在边角。正中心有一颗星',
          '找棋盘正中间的点。',
          '正中心，四个方向都能长',
        ),
        white('H9', '白棋贴着你的子', '现在只有一颗挨着，还不用挡'),
        student(
          ['G8'],
          'G8',
          '按示范走，在第一颗黑棋的左边再下一颗。',
          '新的子要挨着自己的子，才会形成三和四',
          '示范沿着这一排从右往左下。',
          '找紧挨着黑棋的左边。',
          '新的子挨着自己的子，才会形成三和四',
        ),
        white('G9', '白棋横着连了两颗。', '两颗还不用挡。'),
        student(
          ['F8'],
          'F8',
          '顺着这两颗黑棋，再往左下一颗。',
          'F8、G8、H8 三颗连着，两边还空，这是活三',
          '先看自己是不是变成了两边都空的三',
          '沿着两颗黑棋往左找。',
          'F8、G8、H8 三颗连着，两边还空，这是活三',
        ),
        white('O15', '白棋下到远处，没有挡', '对方不挡活三，下一步就要做成活四'),
        student(
          ['E8'],
          'E8',
          '按示范再往左下一颗，做成活四。',
          'E8 到 H8 四颗，两边都空，这是活四',
          '活四已经赢定了',
          '找紧挨着这三颗黑棋的左边。',
          'E8 到 H8 四颗，两边都空，这是活四',
        ),
        white('D8', '白棋堵住左边', '右边还空着'),
        student(
          ['I8'],
          'I8',
          '走右边，连成五颗',
          '右边连成五颗',
          '对方堵住一个点，就走另一个点',
          '回到白棋没有堵住的一头。',
          '右边连成五颗',
        ),
      ]),
    ],
  },
]

export const COACH_LESSONS: readonly Lesson[] = [
  {
    id: 'coach-win', stage: '入门', title: '找到这一步胜棋', summary: '目标是一步连五', coach: true,
    scenes: [position('main', '一步取胜', ['D7', 'E7', 'F7', 'G7'], ['C7', 'I8'], [
      student(['H7'], 'H7', '找到一步就能赢的位置。', '', '', '数一排连续的黑棋，找空着的一头。', '黑棋连成五颗，先走自己的胜点。', { goal: 'win' }),
    ])],
  },
  {
    id: 'coach-block', stage: '入门', title: '先挡，再进攻', summary: '挡住白棋后做自己的活四', coach: true,
    scenes: [position('main', '攻防换手', ['C8', 'E6', 'F6', 'G6'], ['D8', 'E8', 'F8', 'G8'], [
      student(['H8'], 'H8', '白棋就差一步。先挡住它。', '', '', '沿着白棋这一排找空端。', '这一步保住了棋局。', { goal: 'block' }),
      white('E7', '白棋继续在附近接子。', ''),
      student(['D6', 'H6'], 'H6', '轮到你进攻，让四颗黑棋的两头都空着。', '', '', '找自己横着连好的三颗。', '先挡住了白棋，再把自己的三颗变成活四。'),
    ])],
  },
  {
    id: 'coach-double', stage: '进阶', title: '用两头的机会取胜', summary: '先做活四，再找到空的一端', coach: true,
    scenes: [position('main', '两边都能赢', ['F8', 'G8', 'H8'], ['I6'], liveFourSteps)],
  },
]
