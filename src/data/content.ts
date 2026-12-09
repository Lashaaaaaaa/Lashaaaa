/**
 * Everything personal lives here — edit this one file to make the site yours.
 * Swap the photos in /public/photos (keep the file names, or change src paths below).
 */

export const HER_NAME = 'Lashaaa'

export const PLACE = {
  name: 'Avanthi Institute of Engineering & Technology',
  short: 'Avanthi Institute',
  lat: 17.622085,
  lon: 82.7465174,
  latLabel: '17.6221° N',
  lonLabel: '82.7465° E',
  mapUrl: 'https://maps.app.goo.gl/G9M3x52W5YS4eUr16',
}

export type Photo = {
  src: string
  alt: string
  caption: string
  /** small label on the back of a flipping card */
  tag: string
  /** the text written on the back of the card */
  note: string
}

export const photos: Record<string, Photo> = {
  campus: {
    src: '/Lashaaaa/photos/campus.jpg',
    alt: 'Our first photo together',
    caption: 'our first one',
    tag: 'where / 01',
    note: 'My first Private Image 😅',
  },
  chai: {
    src: '/Lashaaaa/photos/chai.jpg',
    alt: 'Illustration surrounded by blue butterflies',
    caption: 'Ala Modalaindi',
    tag: 'where / 02',
    note: 'Ala ee photo tho Modalaindi mana story edo try chesa netho matladadniki 😉',
  },
  road: {
    src: '/Lashaaaa/photos/road.jpg',
    alt: 'Walking hand in hand on the beach at sunset',
    caption: 'the dream : you and beach 🌊',
    tag: 'journey / 03',
    note: 'Neither of us was in a hurry. That was the whole point.',
  },
  streetNight: {
    src: '/Lashaaaa/photos/street-night.jpg',
    alt: 'Inside the 9618 bus',
    caption: 'ala 9618 bus loo',
    tag: 'journey / 02',
    note: 'Nothing happened that night. That is exactly why I remember it.',
  },
  rainWindow: {
    src: '/Lashaaaa/photos/rain-window.jpg',
    alt: 'Illustrated portrait of the two of us',
    caption: 'my special one',
    tag: 'journey / 04',
    note: 'You said the rain sounded like a song. I have heard that song about forty times since.',
  },
  earphones: {
    src: '/Lashaaaa/photos/earphones.jpg',
    alt: 'Portrait in a lavender top',
    caption: 'picchidhana',
    tag: 'archive / 01',
    note: 'ne mundhu birthday ki naku dorikindhi',
  },
  rose: {
    src: '/Lashaaaa/photos/rose.jpg',
    alt: 'Eyes illustration with a pink flower',
    caption: '👀',
    tag: 'archive / 02',
    note: '👀',
  },
  shore: {
    src: '/Lashaaaa/photos/shore.jpg',
    alt: 'Classroom moment',
    caption: 'you, not looking at me',
    tag: 'archive / 03',
    note: 'The moment before you turned around. I think about this frame a lot.',
  },
  fair: {
    src: '/Lashaaaa/photos/fair.jpg',
    alt: 'Offering a red flower',
    caption: 'flowers',
    tag: 'archive / 04',
    note: 'rojuku oo flower nuv tesukokapoyina nenu istha 😊',
  },
  bangles: {
    src: '/Lashaaaa/photos/bangles.jpg',
    alt: 'Smiling with a pink flower in her hair',
    caption: 'nenu icchina flower eee',
    tag: 'archive / 05',
    note: '💮🌸',
  },
  glow: {
    src: '/Lashaaaa/photos/glow.jpg',
    alt: 'Holding hands by the ocean',
    caption: '🫠',
    tag: 'archive / 06',
    note: '🎶 Gaallo telinattunde.. gunde pelinattunde\nTene pattu meeda rraayi\npetti kottinattunde',
  },
  cake: {
    src: '/Lashaaaa/photos/cake.jpg',
    alt: 'Smiling by the ocean waves',
    caption: 'make a wish',
    tag: 'today / 01',
    note: 'Go on. I will wait.',
  },
}

export const chapters = [
  { id: 'space', index: '00', label: 'Orbit' },
  { id: 'wish', index: '01', label: 'Wish' },
  { id: 'college', index: '02', label: 'The start' },
  { id: 'journey', index: '03', label: 'Journey' },
  { id: 'gallery', index: '04', label: 'Gallery' },
  { id: 'letter', index: '05', label: 'Note' },
]

export const journey = [
  {
    index: '01',
    title: 'Our first photo together',
    copy: 'Aa roju date Aug 17 😁2026 Time: 13:51',
    photo: photos.campus,
  },
  {
    index: '02',
    title: 'Ala 9618 bus loo',
    copy: '',
    photo: photos.streetNight,
  },
  {
    index: '03',
    title: 'My Dream with you Has come true 😍',
    copy: 'Nov 6 Time : 16:44 aa roju. Appudu eppudo nuv annavu avi anni ne dreams lone avuthayi ani 😁',
    photo: photos.road,
  },
  {
    index: '04',
    title: 'Naku special',
    copy: 'endhuku ante ee photo nuvve chesavu 🫠 oka paat kuda pettavuu 🎶',
    photo: photos.rainWindow,
  },
]

export const gallery = [
  photos.earphones,
  photos.rose,
  photos.shore,
  photos.fair,
  photos.bangles,
  photos.glow,
]

export const letter = {
  salutation: `${HER_NAME}, ❤️`,
  paragraphs: [
    `Eppudu "No" ane nuvvu, no antav ani telisina kuda malli malli adige nenu. 😅 mana madhya eppudu godava start avuthundho telidhu, endhuku godava padathamo telidhu, konnisarlu asalu endhuku matladukomu kuda ardham kadhu.`,
    `Manam eppudu perfect ga undakapovachu, mana story lo misunderstandings undochu, konni rojulu matladukokapovachu. Kani okati matram nijam — ninnu irritate cheyyadam, neetho godava padatam, malli neethone matladali anukovadam… ivanni naa life lo oka part aipoyayi. ❤️`,
    `e bithday ki ne wish edi ayna adi jaragali ani my hope and keep smiling like always.`,
    `sare mana matte ki occheddhamu,\nme: lv you 😘 bangaam\nyou: no, 🥴 Nonsence\nme: 😘😘\nyou: sooodhii`,
  ],
  closing: `Happy birthday, my love.`,
  signature: 'yours, always',
}
