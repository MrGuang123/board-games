const directory = `${import.meta.env.BASE_URL}game-assets/musics/`

function source(filename: string) {
  return directory + encodeURIComponent(filename)
    .replaceAll("'", '%27')
    .replaceAll('(', '%28')
    .replaceAll(')', '%29')
}

export const MUSIC_TRACKS = [
  {
    id: 'whispering-stream',
    title: 'Whispering Stream',
    artist: "E's Jammy Jams",
    src: source("E's Jammy Jams - Whispering Stream.mp3"),
  },
  {
    id: 'desert-city',
    title: 'Desert City',
    artist: 'Kevin MacLeod',
    src: source('Kevin MacLeod - Desert City.mp3'),
  },
  {
    id: 'farmer-in-the-dell',
    title: 'The Farmer In The Dell (Jump to Bed)',
    artist: "Baby's Nursery Music",
    src: source("Baby's Nursery Music - The Farmer In The Dell(Jump to Bed).mp3"),
  },
] as const

export type MusicTrack = typeof MUSIC_TRACKS[number]
export type MusicTrackId = MusicTrack['id']

export const DEFAULT_MUSIC_TRACK_ID: MusicTrackId = 'farmer-in-the-dell'
