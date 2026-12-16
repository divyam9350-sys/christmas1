export type MemoryCategoryId =
  | 'first-memories'
  | 'funniest-moments'
  | 'favourite-pictures'
  | 'special-dates'
  | 'beautiful-messages'
  | 'things-never-told';

export interface MemoryItemConfig {
  id: string;
  category: MemoryCategoryId;
  title: string;
  dateLabel: string;
  /**
   * Supply a URL or path inside /public/photos/ (e.g. '/photos/first-walk.jpg').
   * Leave undefined or empty to render an artistic editable placeholder frame.
   */
  photoUrl?: string;
  placeholderMotif: 'stars' | 'lanterns' | 'snowglobe' | 'aurora' | 'hearth' | 'crown';
  message: string;
  subtitle: string;
  /** Optional custom audio URL for this memory. Falls back to gentle chime/music. */
  musicUrl?: string;
}

export interface MemoryCategoryConfig {
  id: MemoryCategoryId;
  title: string;
  description: string;
  accentColor: string;
  portalPosition: [number, number, number];
}

export interface QuestDiscoveryConfig {
  id: string;
  chapter: number;
  type: 'letter' | 'ornament' | 'key' | 'message' | 'clue' | 'gift';
  title: string;
  locationLabel: string;
  hint: string;
  letterTitle: string;
  letterBody: string;
  position: [number, number, number];
}

export interface CharacterAppearanceConfig {
  coatColor: string;
  furTrimColor: string;
  scarfColor: string;
  hairColor: string;
  skinTone: string;
  bootColor: string;
  hatColor: string;
}

export interface ChristmasConfig {
  herName: string;
  myName: string;
  introLines: {
    opening: string;
    welcomePrefix: string;
    welcomeSuffix: string;
    buttonLabel: string;
  };
  playerAppearance: CharacterAppearanceConfig;
  santaConfig: {
    coatColor: string;
    dialogueLines: string[];
    giftPromptLabel: string;
  };
  christmasWish: {
    /** Edit this to her real Christmas wish! */
    wishHeadline: string;
    wishDescription: string;
    /** Optional URL/path to a photo, reveal card image, or video in /public/ */
    giftPhotoUrl?: string;
    giftVideoUrl?: string;
    personalLetter: string;
    closingMessage: string;
  };
  audio: {
    /** Optional custom soundtrack URLs; procedural orchestral audio plays if omitted */
    introMusicUrl?: string;
    villageMusicUrl?: string;
    memoryMusicUrl?: string;
    finaleMusicUrl?: string;
  };
  memoryCategories: MemoryCategoryConfig[];
  memories: MemoryItemConfig[];
  quests: QuestDiscoveryConfig[];
}

/**
 * ============================================================================
 * OPERATION CHRISTMAS — MASTER PERSONALIZATION CONFIGURATION
 * ============================================================================
 * Edit this single file to customize her name, your name, photographs,
 * personal messages, memory descriptions, Santa dialogue, and her final wish.
 * Place custom photos/videos in `public/photos/` and reference `/photos/...`.
 */
export const christmasConfig: ChristmasConfig = {
  herName: 'Priiiii',
  myName: 'Divyam',

  introLines: {
    opening:
      'Somewhere beyond the stars, a little world was created for someone very special.',
    welcomePrefix: 'Welcome to your Christmas wonderland,',
    welcomeSuffix: 'Follow the lanterns, gather the hidden memories, and meet Divyam at the summit.',
    buttonLabel: 'Enter Wonderland',
  },

  playerAppearance: {
    coatColor: '#a6142c',
    furTrimColor: '#faf5ed',
    scarfColor: '#e0aa3e',
    hairColor: '#24140e',
    skinTone: '#eec1a4',
    bootColor: '#241512',
    hatColor: '#a6142c',
  },

  santaConfig: {
    coatColor: '#ad142a',
    dialogueLines: [
      'Priiiii... you made it through the snow, the lanterns, the workshop, and every sky of stars.',
      'Every corner of this little universe was crafted by me just to see you smile.',
      'I flew down through the northern lights as your Santa Divyam with one special promise...',
      'I brought the brightest Christmas gift just for you. Open it whenever you are ready, my love.',
    ],
    giftPromptLabel: 'Open Your Christmas Wish',
  },

  christmasWish: {
    // Replace these placeholders with her real wish, photo, or video before sharing!
    wishHeadline: '[Editable Christmas Wish — Add Her Real Wish Here]',
    wishDescription:
      'Configure this surprise in src/config/christmasConfig.ts to reveal the exact gift, trip, promise, or keepsake she wished for.',
    giftPhotoUrl: undefined,
    giftVideoUrl: undefined,
    personalLetter:
      'Thank you for every laugh, every quiet evening, and every adventure we have shared. This entire world is only a tiny reflection of the joy you bring into my life.',
    closingMessage:
      'Out of all the places in this universe, my favourite place will always be wherever you are.',
  },

  audio: {
    introMusicUrl: undefined,
    villageMusicUrl: undefined,
    memoryMusicUrl: undefined,
    finaleMusicUrl: undefined,
  },

  memoryCategories: [
    {
      id: 'first-memories',
      title: 'Our First Memories',
      description: 'Placeholders ready for the moments where our story first began.',
      accentColor: '#ffd27d',
      portalPosition: [-22, 2.2, -16],
    },
    {
      id: 'funniest-moments',
      title: 'Our Funniest Moments',
      description: 'Placeholders ready for inside jokes, uncontrollable laughter, and silly days.',
      accentColor: '#ff8ea1',
      portalPosition: [22, 2.2, -16],
    },
    {
      id: 'favourite-pictures',
      title: 'Our Favourite Pictures',
      description: 'Placeholders ready for your favourite snapshots together.',
      accentColor: '#82e6ff',
      portalPosition: [-26, 2.2, 8],
    },
    {
      id: 'special-dates',
      title: 'Special Dates',
      description: 'Placeholders ready for milestones, anniversaries, and unforgettable nights.',
      accentColor: '#b996ff',
      portalPosition: [26, 2.2, 8],
    },
    {
      id: 'beautiful-messages',
      title: 'Beautiful Messages',
      description: 'Heartfelt notes written just for her, editable anytime.',
      accentColor: '#7affc2',
      portalPosition: [-14, 2.2, 26],
    },
    {
      id: 'things-never-told',
      title: 'Things I Never Told Her',
      description: 'Quiet truths and secret appreciations saved under the northern stars.',
      accentColor: '#ffe9a8',
      portalPosition: [14, 2.2, 26],
    },
  ],

  memories: [
    {
      id: 'mem-1',
      category: 'first-memories',
      title: 'Placeholder Memory I — The Beginning',
      dateLabel: 'Editable Date',
      photoUrl: undefined,
      placeholderMotif: 'stars',
      subtitle: 'Our First Memories',
      message:
        'Add your real photograph and the story of how everything began in src/config/christmasConfig.ts.',
    },
    {
      id: 'mem-2',
      category: 'first-memories',
      title: 'Placeholder Memory II — First Spark',
      dateLabel: 'Editable Date',
      photoUrl: undefined,
      placeholderMotif: 'lanterns',
      subtitle: 'Our First Memories',
      message:
        'Replace this note with a moment you still replay in your head from those early days.',
    },
    {
      id: 'mem-3',
      category: 'funniest-moments',
      title: 'Placeholder Memory III — Endless Laughter',
      dateLabel: 'Editable Date',
      photoUrl: undefined,
      placeholderMotif: 'snowglobe',
      subtitle: 'Our Funniest Moments',
      message:
        'Add your funniest photo and the inside joke that still makes both of you laugh.',
    },
    {
      id: 'mem-4',
      category: 'funniest-moments',
      title: 'Placeholder Memory IV — Pure Chaos',
      dateLabel: 'Editable Date',
      photoUrl: undefined,
      placeholderMotif: 'lanterns',
      subtitle: 'Our Funniest Moments',
      message:
        'Write down a favourite bloopers story or chaotic adventure you never want to forget.',
    },
    {
      id: 'mem-5',
      category: 'favourite-pictures',
      title: 'Placeholder Memory V — Golden Frame',
      dateLabel: 'Editable Date',
      photoUrl: undefined,
      placeholderMotif: 'aurora',
      subtitle: 'Our Favourite Pictures',
      message:
        'Drop in the photograph you look at whenever you want to smile instantly.',
    },
    {
      id: 'mem-6',
      category: 'favourite-pictures',
      title: 'Placeholder Memory VI — Side by Side',
      dateLabel: 'Editable Date',
      photoUrl: undefined,
      placeholderMotif: 'hearth',
      subtitle: 'Our Favourite Pictures',
      message:
        'Add another cherished picture and explain why this frame means so much to you.',
    },
    {
      id: 'mem-7',
      category: 'special-dates',
      title: 'Placeholder Memory VII — A Date to Remember',
      dateLabel: 'Editable Date',
      photoUrl: undefined,
      placeholderMotif: 'crown',
      subtitle: 'Special Dates',
      message:
        'Customize this with a special milestone, celebration, or date night memory.',
    },
    {
      id: 'mem-8',
      category: 'special-dates',
      title: 'Placeholder Memory VIII — Under Winter Lights',
      dateLabel: 'Editable Date',
      photoUrl: undefined,
      placeholderMotif: 'stars',
      subtitle: 'Special Dates',
      message:
        'Add a special date description and photograph here.',
    },
    {
      id: 'mem-9',
      category: 'beautiful-messages',
      title: 'A Note for Quiet Nights',
      dateLabel: 'Personal Message',
      photoUrl: undefined,
      placeholderMotif: 'hearth',
      subtitle: 'Beautiful Messages',
      message:
        'Whenever the world feels loud or heavy, remember you never walk through any season alone.',
    },
    {
      id: 'mem-10',
      category: 'beautiful-messages',
      title: 'Why You Shine',
      dateLabel: 'Personal Message',
      photoUrl: undefined,
      placeholderMotif: 'aurora',
      subtitle: 'Beautiful Messages',
      message:
        'Your kindness turns ordinary days into memories worth building an entire winter universe around.',
    },
    {
      id: 'mem-11',
      category: 'things-never-told',
      title: 'Secret I — How I Notice',
      dateLabel: 'Unspoken Truth',
      photoUrl: undefined,
      placeholderMotif: 'stars',
      subtitle: 'Things I Never Told Her',
      message:
        'Edit this secret note with something sweet you noticed about her and never told her out loud.',
    },
    {
      id: 'mem-12',
      category: 'things-never-told',
      title: 'Secret II — What You Mean to Me',
      dateLabel: 'Unspoken Truth',
      photoUrl: undefined,
      placeholderMotif: 'crown',
      subtitle: 'Things I Never Told Her',
      message:
        'Add a heartfelt confession or promise saved just for her eyes.',
    },
  ],

  quests: [
    {
      id: 'quest-letter-village',
      chapter: 1,
      type: 'letter',
      title: 'The Mysterious Lantern Letter',
      locationLabel: 'Village Square Christmas Tree',
      hint: 'Approach the giant glowing Christmas Tree in the heart of the village.',
      letterTitle: 'Chapter I — A Letter Tied with Gold Ribbon',
      letterBody:
        'Dearest traveler, this snowy village woke up just for you. Seek the three tokens scattered across the Crystal Cave, the Castle Courtyard, and Santa’s Workshop—then follow the northern lights up the mountain path.',
      position: [0, 0, 0],
    },
    {
      id: 'quest-key-cave',
      chapter: 2,
      type: 'key',
      title: 'The Frostbound Crystal Key',
      locationLabel: 'Hidden Crystal Ice Cave',
      hint: 'Cross the wooden bridge toward the glowing blue ice cavern in the northwest valley.',
      letterTitle: 'Chapter II — The Crystal Key',
      letterBody:
        'Inside the singing ice cave, you uncovered a shimmering Starlight Key. It hums softly whenever you face the Magical Christmas Castle.',
      position: [-46, 0, -34],
    },
    {
      id: 'quest-ornament-castle',
      chapter: 3,
      type: 'ornament',
      title: 'The Memory Castle Ornament',
      locationLabel: 'Magical Christmas Castle Portal',
      hint: 'Unlock the Castle Courtyard in the northeast and step near the Memory Universe Portal.',
      letterTitle: 'Chapter III — Portal of Memories',
      letterBody:
        'The Starlight Key awakened the Castle Portal! Step inside the Memory Universe whenever you wish to walk among floating frames, or continue toward Santa’s Workshop.',
      position: [44, 0, -36],
    },
    {
      id: 'quest-clue-workshop',
      chapter: 4,
      type: 'clue',
      title: 'The Workshop Reindeer Bell',
      locationLabel: "Santa's Workshop",
      hint: 'Visit Santa’s bustling Workshop in the east to inspect the sleigh and control room.',
      letterTitle: 'Chapter IV — Santa’s Control Room Clue',
      letterBody:
        'The elves whispered a secret: Santa already left his desk with one final gift, climbing past the frozen lake to the Mountain Summit beneath the Aurora.',
      position: [48, 0, 26],
    },
    {
      id: 'quest-message-lake',
      chapter: 5,
      type: 'message',
      title: 'The Frozen Lake Starlight Note',
      locationLabel: 'Frozen Lake Pier',
      hint: 'Walk across the arched bridge beside the Frozen Lake on your way toward the southern summit trail.',
      letterTitle: 'Chapter V — Reflection on the Ice',
      letterBody:
        'Halfway up the lantern-lit ridge, a silver bell chimes in the wind. One final climb leads to the Summit Tree—where your Santa is waiting.',
      position: [-26, 0, 34],
    },
    {
      id: 'quest-gift-summit',
      chapter: 6,
      type: 'gift',
      title: 'Meet Your Santa at the Summit',
      locationLabel: 'Mountain Summit Sanctuary',
      hint: 'Climb the glowing mountain trail to the towering Summit Christmas Tree.',
      letterTitle: 'Final Chapter — The Christmas Wish',
      letterBody:
        'Your Santa stands beneath the Northern Lights with your final gift.',
      position: [0, 0, 74],
    },
  ],
};
