/** Public hire roster shown on /creators. Photos live in public/creators. */

export type RosterWork = {
  mediaType: "IMAGE" | "VIDEO" | "EMBED";
  title: string;
  description: string;
  campaignType: string;
  brandName: string;
  url: string;
};

export type RosterCreator = {
  email: string;
  name: string;
  slug: string;
  bio: string;
  city: string;
  state: string;
  categories: string[];
  languages: string[];
  coverUrl: string;
  websiteUrl?: string;
  availability: string;
  channels: Array<{
    channel: "INSTAGRAM" | "TIKTOK" | "YOUTUBE";
    handle: string;
    followers: number;
    engagementRate: number;
    averageViews: number;
  }>;
  work: RosterWork[];
};

export const PUBLIC_CREATOR_ROSTER: RosterCreator[] = [
  {
    email: "amaka@woosh.test",
    name: "Amaka Eze",
    slug: "amaka-eze",
    bio: "Abuja kitchens on camera. Steam, plates, and a gimbal that actually cooks — not a styled empty counter.",
    city: "Abuja",
    state: "FCT",
    categories: ["Food & Drink", "Lifestyle"],
    languages: ["English", "Igbo", "Pidgin"],
    coverUrl: "/creators/amaka-cover.jpg",
    availability: "Two retainers a month. Abuja first; Lagos with notice.",
    channels: [
      { channel: "INSTAGRAM", handle: "amaka.creates", followers: 85_000, engagementRate: 4.2, averageViews: 18_400 },
      { channel: "TIKTOK", handle: "amaka.table", followers: 61_200, engagementRate: 6.4, averageViews: 42_000 },
    ],
    work: [
      {
        mediaType: "IMAGE",
        title: "Gimbal jollof for Palm Cola",
        description: "Knife, steam, and the phone already rolling on the counter.",
        campaignType: "Feed post",
        brandName: "Palm Cola",
        url: "/creators/amaka-work-1.jpg",
      },
      {
        mediaType: "IMAGE",
        title: "Kitchen gold hour",
        description: "Hands, oil, and a recipe the comment section actually cooks.",
        campaignType: "Reel / Short",
        brandName: "Kora Beauty",
        url: "/creators/amaka-work-2.jpg",
      },
      {
        mediaType: "IMAGE",
        title: "Night market plate",
        description: "Street light, suya smoke, and a product that belongs there.",
        campaignType: "UGC ad",
        brandName: "Demo Drinks",
        url: "/creators/amaka-work-3.jpg",
      },
    ],
  },
  {
    email: "idris@woosh.test",
    name: "Olanrewaju Idris",
    slug: "olanrewaju-idris",
    bio: "Lagos. Managing Partner at Neukleos — digital brands across West Africa. Strategy, content, and the money that has to hold.",
    city: "Lagos",
    state: "Lagos",
    categories: ["Business", "Finance"],
    languages: ["English", "Yoruba", "Pidgin"],
    coverUrl: "/creators/olanrewaju-idris.png",
    websiteUrl: "https://www.linkedin.com/in/olanrewaju-idris-338135b5/",
    availability: "Lagos first. West Africa retainers with notice.",
    channels: [
      { channel: "INSTAGRAM", handle: "olanrewaju.idris", followers: 28_400, engagementRate: 3.6, averageViews: 8_200 },
      { channel: "YOUTUBE", handle: "OlanrewajuIdris", followers: 11_200, engagementRate: 3.1, averageViews: 6_400 },
    ],
    work: [
      {
        mediaType: "IMAGE",
        title: "On camera for African brands",
        description: "Direct to camera. Clean frame. The brief stays in the room.",
        campaignType: "Feed post",
        brandName: "Neukleos",
        url: "/creators/olanrewaju-idris.png",
      },
    ],
  },
  {
    email: "zainab@woosh.test",
    name: "Zainab Fits",
    slug: "zainab-fits",
    bio: "Kano fashion, hijab lines, clothes that move. Editorial when you need it. Street when you don’t.",
    city: "Kano",
    state: "Kano",
    categories: ["Fashion"],
    languages: ["English", "Hausa"],
    coverUrl: "/creators/zainab-cover.jpg",
    availability: "Lookbooks and fittings. Travel for big drops.",
    channels: [
      { channel: "INSTAGRAM", handle: "zainab.fits", followers: 96_400, engagementRate: 3.8, averageViews: 22_000 },
      { channel: "YOUTUBE", handle: "zainabfits", followers: 45_000, engagementRate: 3.4, averageViews: 19_800 },
    ],
    work: [
      {
        mediaType: "IMAGE",
        title: "Hijab in the red light",
        description: "A close frame, a sharp earring, fabric that reads on a phone.",
        campaignType: "Feed post",
        brandName: "Demo Fashion",
        url: "/creators/zainab-work-1.jpg",
      },
      {
        mediaType: "IMAGE",
        title: "Tailor light",
        description: "Workshop dust and a finished look in the same story.",
        campaignType: "Reel / Short",
        brandName: "Kora Beauty",
        url: "/creators/zainab-work-2.jpg",
      },
      {
        mediaType: "IMAGE",
        title: "Night cloth",
        description: "City glass, gold thread, no catalogue stiffness.",
        campaignType: "Feed post",
        brandName: "Demo Fashion",
        url: "/creators/zainab-cover.jpg",
      },
    ],
  },
  {
    email: "kelechi@woosh.test",
    name: "Kelechi Eats",
    slug: "kelechi-eats",
    bio: "Lagos plates, close-up steam, and food that makes you hungry before the caption lands. He cooks on camera.",
    city: "Lagos",
    state: "Lagos",
    categories: ["Food & Drink", "Lifestyle"],
    languages: ["English", "Igbo", "Pidgin"],
    coverUrl: "/creators/kelechi-cover.jpg",
    availability: "Restaurant days and home cooks. Two shoots a week.",
    channels: [
      { channel: "INSTAGRAM", handle: "kelechi.eats", followers: 162_000, engagementRate: 5.1, averageViews: 41_000 },
      { channel: "TIKTOK", handle: "kelechi.eats", followers: 128_000, engagementRate: 7.8, averageViews: 88_000 },
    ],
    work: [
      {
        mediaType: "IMAGE",
        title: "Pepper soup, no filter",
        description: "Heat you can see. A bowl a brand can own.",
        campaignType: "Reel / Short",
        brandName: "Palm Cola",
        url: "/creators/kelechi-work-2.jpg",
      },
      {
        mediaType: "IMAGE",
        title: "Chop bar night",
        description: "Hands, neon, and a product that survives the mess.",
        campaignType: "UGC ad",
        brandName: "Demo Drinks",
        url: "/creators/kelechi-work-1.jpg",
      },
    ],
  },
  {
    email: "lola@woosh.test",
    name: "Lola Moves",
    slug: "lola-moves",
    bio: "Dance, body, and music that hits. Fitness brands that want movement, not a lecture.",
    city: "Lagos",
    state: "Lagos",
    categories: ["Fitness & Wellness", "Music"],
    languages: ["English", "Yoruba", "Pidgin"],
    coverUrl: "/creators/lola-cover.jpg",
    availability: "Studio and rooftop. Music clearances on the brief.",
    channels: [
      { channel: "TIKTOK", handle: "lola.moves", followers: 340_000, engagementRate: 8.2, averageViews: 210_000 },
      { channel: "INSTAGRAM", handle: "lola.moves", followers: 118_000, engagementRate: 4.7, averageViews: 36_000 },
    ],
    work: [
      {
        mediaType: "IMAGE",
        title: "Studio eight-count",
        description: "Sweat, form, a drop that the duet stitch actually uses.",
        campaignType: "Reel / Short",
        brandName: "Demo Fitness",
        url: "/creators/lola-work-1.jpg",
      },
      {
        mediaType: "IMAGE",
        title: "Mirror work",
        description: "Form, fabric, and a product that stays on in the spin.",
        campaignType: "UGC ad",
        brandName: "Kora Beauty",
        url: "/creators/lola-work-2.jpg",
      },
      {
        mediaType: "IMAGE",
        title: "After the drop",
        description: "Still breathing. The product is in the room, not in the caption.",
        campaignType: "Feed post",
        brandName: "Palm Cola",
        url: "/creators/lola-work-3.jpg",
      },
    ],
  },
  {
    email: "seyi@woosh.test",
    name: "Seyi Adebayo",
    slug: "seyi-adebayo",
    bio: "Ring light, palette, the close-up. Beauty tutorials a brand can actually run as ads.",
    city: "Lagos",
    state: "Lagos",
    categories: ["Beauty", "Lifestyle"],
    languages: ["English", "Yoruba"],
    coverUrl: "/creators/seyi-cover.jpg",
    availability: "Beauty days in studio. Shade matching on set.",
    channels: [
      { channel: "INSTAGRAM", handle: "seyi.adebayo", followers: 154_000, engagementRate: 4.9, averageViews: 33_000 },
      { channel: "YOUTUBE", handle: "SeyiSkin", followers: 62_000, engagementRate: 3.6, averageViews: 28_400 },
    ],
    work: [
      {
        mediaType: "IMAGE",
        title: "Tutorial take",
        description: "Ring light, palette, a product that has to hold in real light.",
        campaignType: "Feed post",
        brandName: "Kora Beauty",
        url: "/creators/seyi-work-1.jpg",
      },
      {
        mediaType: "IMAGE",
        title: "The night routine",
        description: "Bathroom tile, quiet talk, a serum that earns the close-up.",
        campaignType: "Reel / Short",
        brandName: "Kora Beauty",
        url: "/creators/seyi-work-2.jpg",
      },
    ],
  },
  {
    email: "adaeze@woosh.test",
    name: "Adaeze Okonkwo",
    slug: "adaeze-okonkwo",
    bio: "Enugu to Abuja on the phone. City stories, culture cuts, and brands that want the walk, not the pose.",
    city: "Enugu",
    state: "Enugu",
    categories: ["News & Culture", "Travel"],
    languages: ["English", "Igbo"],
    coverUrl: "/creators/adaeze-cover.jpg",
    availability: "Field pieces and studio talks. West Africa travel.",
    channels: [
      { channel: "YOUTUBE", handle: "adaeze.ok", followers: 88_000, engagementRate: 4.1, averageViews: 31_000 },
      { channel: "INSTAGRAM", handle: "adaeze.ok", followers: 71_500, engagementRate: 3.3, averageViews: 14_200 },
    ],
    work: [
      {
        mediaType: "IMAGE",
        title: "On the line",
        description: "A city in her hand. The brand walks with it, it doesn’t interrupt.",
        campaignType: "Feed post",
        brandName: "Palm Cola",
        url: "/creators/adaeze-work-1.jpg",
      },
      {
        mediaType: "IMAGE",
        title: "Two on the brief",
        description: "A travel cut with a product they actually pass between them.",
        campaignType: "YouTube integration",
        brandName: "Demo Travel",
        url: "/creators/adaeze-work-2.jpg",
      },
    ],
  },
  {
    email: "tomiwa@woosh.test",
    name: "Tomiwa Bello",
    slug: "tomiwa-bello",
    bio: "Ibadan. Glasses on, camera rolling. Talking-head reviews and product stories that feel like a friend, not a catalogue.",
    city: "Ibadan",
    state: "Oyo",
    categories: ["Home & DIY", "Lifestyle"],
    languages: ["English", "Yoruba"],
    coverUrl: "/creators/tomiwa-cover.jpg",
    availability: "Home sets in Ibadan and Lagos. Weekend installs.",
    channels: [
      { channel: "INSTAGRAM", handle: "tomiwa.bello", followers: 67_200, engagementRate: 4.4, averageViews: 16_800 },
      { channel: "YOUTUBE", handle: "TomiwaHome", followers: 24_100, engagementRate: 3.2, averageViews: 11_400 },
    ],
    work: [
      {
        mediaType: "IMAGE",
        title: "The still take",
        description: "Glasses, a pause, a product that a brand can sit with.",
        campaignType: "Feed post",
        brandName: "Demo Home",
        url: "/creators/tomiwa-work-1.jpg",
      },
      {
        mediaType: "IMAGE",
        title: "Object study",
        description: "A still life that still feels like a person lives here.",
        campaignType: "Reel / Short",
        brandName: "Kora Beauty",
        url: "/creators/tomiwa-work-2.jpg",
      },
    ],
  },
  {
    email: "tolu@woosh.test",
    name: "Tolu Ajayi",
    slug: "tolu-ajayi",
    bio: "Lagos energy, clean frames. Lifestyle that smiles first — the city without the noise.",
    city: "Lagos",
    state: "Lagos",
    categories: ["Lifestyle", "Travel"],
    languages: ["English", "Yoruba", "Pidgin"],
    coverUrl: "/creators/tolu-cover.jpg",
    availability: "Evenings and weekends. Lagos first.",
    channels: [
      { channel: "INSTAGRAM", handle: "tolu.ajayi", followers: 98_400, engagementRate: 4.8, averageViews: 22_100 },
      { channel: "TIKTOK", handle: "tolu.ajayi", followers: 54_200, engagementRate: 5.6, averageViews: 38_000 },
    ],
    work: [
      {
        mediaType: "IMAGE",
        title: "The first smile",
        description: "A close frame, a Lagos laugh, and a product that looks like it lives here.",
        campaignType: "Feed post",
        brandName: "Palm Cola",
        url: "/creators/tolu-work-1.jpg",
      },
      {
        mediaType: "IMAGE",
        title: "Pass the phone",
        description: "Two people, one product, a partnership that actually looks shared.",
        campaignType: "Reel / Short",
        brandName: "Demo Travel",
        url: "/creators/tolu-work-2.jpg",
      },
    ],
  },
  {
    email: "nneka@woosh.test",
    name: "Nneka Voice",
    slug: "nneka-voice",
    bio: "Port Harcourt. Colour, cloth, and a voice that carries. Beauty that walks, not just sits in a close-up.",
    city: "Port Harcourt",
    state: "Rivers",
    categories: ["Beauty", "Music"],
    languages: ["English", "Igbo"],
    coverUrl: "/creators/nneka-cover.jpg",
    availability: "Two beauty retainers. Voiceovers with 48-hour turnaround.",
    channels: [
      { channel: "INSTAGRAM", handle: "nneka.voice", followers: 112_000, engagementRate: 5.1, averageViews: 28_400 },
      { channel: "YOUTUBE", handle: "NnekaVoice", followers: 41_600, engagementRate: 3.8, averageViews: 19_200 },
    ],
    work: [
      {
        mediaType: "IMAGE",
        title: "Yellow wrap, full walk",
        description: "Colour first. A frame that sells the cloth before it sells a claim.",
        campaignType: "UGC ad",
        brandName: "Kora Beauty",
        url: "/creators/nneka-work-1.jpg",
      },
      {
        mediaType: "IMAGE",
        title: "Booth take",
        description: "A voice that carries a product without shouting it.",
        campaignType: "YouTube integration",
        brandName: "Demo Audio",
        url: "/creators/nneka-work-2.jpg",
      },
    ],
  },
  {
    email: "chioma@woosh.test",
    name: "Chioma Okeke",
    slug: "chioma-okeke",
    bio: "Lagos fashion with a headwrap and a walk. Editorial when you need it. Street when you don’t.",
    city: "Lagos",
    state: "Lagos",
    categories: ["Lifestyle", "Fashion"],
    languages: ["English", "Igbo", "Pidgin"],
    coverUrl: "/creators/chioma-cover.jpg",
    availability: "Two retainers and four one-off campaigns a month. Lagos first; travel with notice.",
    channels: [
      { channel: "INSTAGRAM", handle: "chioma.okeke", followers: 120_600, engagementRate: 5.1, averageViews: 82_400 },
      { channel: "TIKTOK", handle: "chioma.creates", followers: 89_400, engagementRate: 7.3, averageViews: 108_000 },
      { channel: "YOUTUBE", handle: "ChiomaCreates", followers: 28_700, engagementRate: 4.1, averageViews: 31_500 },
    ],
    work: [
      {
        mediaType: "IMAGE",
        title: "Editorial beauty story",
        description: "Art direction and product-led photography for a Lagos beauty launch.",
        campaignType: "Feed post",
        brandName: "Demo Beauty",
        url: "/creators/chioma-work-1.jpg",
      },
      {
        mediaType: "IMAGE",
        title: "City style campaign",
        description: "Street-style photography and styling built for a fashion carousel.",
        campaignType: "Feed post",
        brandName: "Demo Fashion",
        url: "/creators/chioma-work-2.jpg",
      },
      {
        mediaType: "IMAGE",
        title: "Warm on-camera review",
        description: "A close frame that sells the cloth before it sells a claim.",
        campaignType: "Reel / Short",
        brandName: "Kora Beauty",
        url: "/creators/chioma-work-3.jpg",
      },
    ],
  },
];
