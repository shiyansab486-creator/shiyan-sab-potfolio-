export type ResumeEducation = {
  degree: string;
  institution: string;
  period: string;
  bullets: string[];
};

export type ResumeProject = {
  name: string;
  bullets: string[];
};

export type SkillItem = {
  title: string;
  tags: string[];
  percentage: number;
  icon: string;
};

export type ExperienceItem = {
  year: string;
  title: string;
  subtitle: string;
  description: string;
};

export type VideoExperienceItem = {
  id: string;
  slotNumber: number;
  title: string;
  category: string;
  src: string;
  fileName: string;
  caption: string;
  durationSec?: number;
  fileSize?: number;
  isPublished?: boolean;
  fromDb?: boolean;
};

export type ProjectItem = {
  id: string;
  name: string;
  category: string;
  stack: string[];
  description: string;
  result: string;
  link?: string;
  accentFrom: string;
  accentTo: string;
  mockLabel: string;
  details: string[];
};

export type TestimonialItem = {
  name: string;
  role: string;
  text: string;
  rating: number;
};

export type ServiceItem = {
  number: string;
  category: string;
  title: string;
  price: string;
  description: string;
  features: string[];
  image: string;
};

export const serviceCatalog: ServiceItem[] = [
  {
    number: "01",
    category: "Personal Branding",
    title: "Personal Portfolio Website",
    price: "₹3,000",
    description: "A professional online presence to showcase your identity, skills and work.",
    features: [
      "Personal introduction and About section",
      "Skills and services presentation",
      "Project and work showcase",
      "Contact information section",
      "Responsive, modern layout",
    ],
    image: "/catalog/page-2.jpg",
  },
  {
    number: "02",
    category: "Web Development",
    title: "Website / Project Development",
    price: "₹2,000 – ₹2,500",
    description: "A focused website or project developed according to your requirements.",
    features: [
      "Custom website and project builds",
      "Landing pages and basic websites",
      "Project-specific design approach",
      "Responsive page layouts",
      "Clean and professional interface",
    ],
    image: "/catalog/page-3.jpg",
  },
  {
    number: "03",
    category: "Digital Invitations",
    title: "Wedding Invitation",
    price: "₹2,000",
    description: "A digital wedding invitation designed to share your special day beautifully.",
    features: [
      "Digital wedding invitation design",
      "Couple names and event details",
      "Date, time and venue information",
      "Elegant, coordinated visual style",
      "Share-ready digital format",
    ],
    image: "/catalog/page-4.jpg",
  },
  {
    number: "04",
    category: "Digital Invitations",
    title: "Engagement Invitation",
    price: "₹2,000",
    description: "A personalized digital invitation for your engagement celebration.",
    features: [
      "Digital engagement invitation design",
      "Personalized names and details",
      "Date, time and venue information",
      "Creative and premium layout",
      "Share-ready digital format",
    ],
    image: "/catalog/page-5.jpg",
  },
];

export const TOTAL_VIDEO_SLOTS = 31;

export const VIDEO_CATEGORIES = [
  "Cinematic Edit",
  "Brand Reel",
  "Content Cut",
  "Instagram Reel",
  "Promotional Video",
  "Product Showcase",
  "Commercial Ad",
] as const;

export const profile = {
  name: "Ahammad Shiyan Sab",
  shortName: "Shiyan Sab",
  photo: "/assets/shiyan-portrait.jpg",
  editorialPhoto: "/assets/shiyan-cutout.png",
  title: "Digital Marketer, Web Developer, Videographer & Content Creator",
  tagline: "I Build Brands, Create Stories & Develop Digital Experiences.",
  subTagline: "Digital Marketer · Web Developer · Videographer · Content Creator",
  email: "shiyansab486@gmail.com",
  phone: "+91 7338534272",
  phoneRaw: "7338534272",
  location: "Honnavar, Karnataka, India",
  workingBase: "Based in Honnavar, India — Available for Work",
  linkedin: "https://www.linkedin.com/in/shiyan-sab-18666730a/",
  github: "https://github.com/shiyansab486-creator",
  portfolio: "https://shiyansab.portfolio",
  instagram: "https://www.instagram.com/shinu_shiyan_/",
  youtube: "https://youtube.com/@shiyansab486",
};

export const resumeData = {
  name: "Ahammad Shiyan Sab",
  title: "Digital Marketing & Content Creation Professional",
  location: "Honnavar, Karnataka, India",
  email: "shiyansab486@gmail.com",
  phone: "+917338534272",
  links: {
    linkedinLabel: "linkedin.com/in/shiyansab",
    linkedinHref: "https://www.linkedin.com/in/shiyansab",
    githubLabel: "github.com/shiyansab486-creator",
    githubHref: "https://github.com/shiyansab486-creator",
    portfolioLabel: "shiyansab-portfolio",
  },
  summary:
    "Digital Marketing & Content Creation Professional with 11 Months of Combined Experience — including 3 Months as a Digital Marketing Intern at Zephyr Technologies, 1 Month as a Social Media Handler at Clipzo, and 7 Months working with various freelance clients. Skilled in content creation, storytelling, scriptwriting, photography, videography, video direction, creative direction, brand communication, social media handling, and digital content planning. Experienced in developing creative concepts and producing visual content aligned with client and brand requirements. Also possess a foundation in graphic design, business analytics, market research, and web development.",
  skillGroups: [
    {
      label: "Content & Creative",
      items: "Content Creation | Storytelling | Scriptwriting | Creative Concept Development | Content Planning",
    },
    {
      label: "Visual Production",
      items: "Photography | Videography | Video Direction | Directing | Shot Planning | Visual Composition",
    },
    {
      label: "Digital Marketing & Branding",
      items: "Digital Marketing Strategy | Digital Branding | Brand Communication | Social Media Handling | Social Media Content Strategy | Audience Engagement",
    },
    {
      label: "Research & Business",
      items: "Market Research | Competitor Analysis | Consumer Analysis | SWOT Analysis | Business Analytics",
    },
    {
      label: "Tools & Design",
      items: "Canva | Photoshop | Meta Business Suite | ChatGPT | Graphic Design",
    },
    {
      label: "Web & Technical",
      items: "HTML | CSS | JavaScript | React | Vite | Tailwind CSS",
    },
    {
      label: "Soft Skills",
      items: "Communication | Teamwork | Creativity | Problem-Solving | Time Management",
    },
  ],
  experience: [
    {
      role: "Digital Marketing Intern (3 Months)",
      organization: "Zephyr Technologies Pvt. Ltd., Mangaluru",
      bullets: [
        "Supported the development of digital content and creative marketing strategies for business projects.",
        "Created marketing concepts and branding materials aligned with different client and brand requirements.",
        "Conducted market research and competitor analysis to support brand positioning.",
        "Collaborated on brand analysis projects and presented practical recommendations.",
      ],
    },
    {
      role: "Social Media Handler (1 Month)",
      organization: "Clipzo",
      bullets: ["Worked as a Social Media Handler at Clipzo for one month."],
    },
    {
      role: "Freelance Visual Content Creator (7 Months)",
      organization: "Freelance — For Various Clients",
      bullets: [
        "Worked with multiple clients on visual content creation, photography, and videography projects.",
        "Developed creative concepts, storylines, and scripts based on project objectives and brand identity.",
        "Planned shots and supported video direction, directing, lighting, and on-location production.",
        "Delivered visual content aligned with client requirements, timelines, and revisions.",
      ],
    },
  ],
  education: [
    {
      degree: "Advanced Digital Marketing Program (Completed June 2026)",
      institution: "Zephyr Technologies Pvt. Ltd., Mangaluru",
      period: "Completed June 2026",
      bullets: [
        "Training in content creation, digital marketing strategy, branding, and digital business strategy.",
        "Market research, brand communication, and social media content planning.",
        "Hands-on exposure to real-world brand analysis and creative campaign planning.",
      ],
    },
    {
      degree: "Pre-University Course (PUC) (2022 – 2024)",
      institution: "",
      period: "2022 – 2024",
      bullets: [
        "Core subjects: Accountancy, Business Studies, Economics, Statistics, and English.",
        "Strong foundation in business fundamentals and analytical thinking.",
      ],
    },
  ] satisfies ResumeEducation[],
  projects: [
    {
      name: "Organic Skincare Brand Analysis",
      bullets: ["Brand research, competitor benchmarking, and digital content strategy."],
    },
    {
      name: "Apple iPhone Brand Analysis",
      bullets: ["Studied branding, consumer perception, and digital positioning."],
    },
    {
      name: "Luxury Perfume Brand Analysis",
      bullets: ["Researched market trends and developed brand communication ideas."],
    },
    {
      name: "Affordable Shoe Brand Study",
      bullets: ["Designed a digital-first plan targeting budget-conscious consumers."],
    },
    {
      name: "3C Laundry Marketing Strategy",
      bullets: ["Franchise model with SWOT analysis and brand benchmarking."],
    },
    {
      name: "Talipady Weaver's Co-Operative Society Study",
      bullets: ["Mobile-app laundry franchise concept with SWOT and brand benchmarking."],
    },
    {
      name: "Personal Portfolio Website (React + Vite)",
      bullets: ["Responsive portfolio built with React, Vite, Tailwind CSS; deployed on Vercel via GitHub."],
    },
  ] satisfies ResumeProject[],
  certifications: [
    { name: "Advanced Digital Marketing Program", detail: "Zephyr Technologies Pvt. Ltd., Mangaluru" },
    { name: "Digital Marketing (6 Months)", detail: "Certified Course" },
    { name: "Web Development (6 Months)", detail: "Certified Course (HTML, CSS, JavaScript, MERN Basics)" },
    { name: "Business Analytics (6 Months)", detail: "Certified Course" },
    { name: "Graphic Designing (6 Months)", detail: "Certified Course (Photoshop & Canva)" },
    { name: "Office Automation Certificate", detail: "Manipal Institute of Computer Education (MICE)" },
  ],
  awards: [
    {
      label: "Certificate of Excellence",
      detail: "Best Speaker, Zephyr Technologies (2025).",
    },
    {
      label: "",
      detail: "Demonstrated teamwork, discipline, and leadership through active sports participation.",
    },
  ],
  skills: [
    "Content Creation",
    "Storytelling",
    "Scriptwriting",
    "Videography",
    "Video Direction",
    "Digital Marketing Strategy",
    "Social Media Handling",
    "Market Research",
    "SWOT Analysis",
    "Canva",
    "Photoshop",
    "React & Vite",
  ],
  languages: ["English", "Kannada", "Hindi", "Malayalam"],
};

export const aboutStats = [
  { label: "Years Learning", value: 2, suffix: "+" },
  { label: "Projects Done", value: 10, suffix: "+" },
  { label: "Languages", value: 4, suffix: "" },
] as const;

export const aboutTimeline = [
  {
    year: "2022–2024",
    title: "Pre-University Course",
    subtitle: "Business & analytics foundation",
  },
  {
    year: "Sep 2025–Now",
    title: "Zephyr Technologies, Mangaluru",
    subtitle: "Multi-Disciplinary Technology & Business Program",
  },
  {
    year: "2026",
    title: "Freelance Projects",
    subtitle: "Market research, brand strategy, SEO & content creation",
  },
  {
    year: "1 Month",
    title: "Clipzo — Social Media Handler",
    subtitle: "Worked as a social media handler managing content, reels, scheduling & brand engagement",
  },
] as const;

export const skills: SkillItem[] = [
  {
    title: "Digital Marketing",
    tags: ["SEO", "SEM", "Meta Ads", "Google Ads", "Analytics"],
    percentage: 87,
    icon: "megaphone",
  },
  {
    title: "Content Strategy",
    tags: ["Storytelling", "Brand Voice", "Calendar", "Copywriting"],
    percentage: 82,
    icon: "pen-tool",
  },
  {
    title: "Social Media",
    tags: ["Instagram", "YouTube", "Growth", "Community"],
    percentage: 85,
    icon: "share-2",
  },
  {
    title: "Web Development",
    tags: ["HTML", "CSS", "JavaScript", "Vite"],
    percentage: 70,
    icon: "code-2",
  },
  {
    title: "Videography",
    tags: ["Cinematography", "Color Grading", "Editing", "Reels"],
    percentage: 90,
    icon: "clapperboard",
  },
  {
    title: "Brand Development",
    tags: ["Identity", "Positioning", "SWOT", "Research"],
    percentage: 80,
    icon: "sparkles",
  },
  {
    title: "Photoshop & Design",
    tags: ["Compositing", "Retouching", "Mockups"],
    percentage: 89,
    icon: "swatch-book",
  },
  {
    title: "Market Research",
    tags: ["Competitor Analysis", "Audience Mapping", "Buyer Persona", "PESTEL"],
    percentage: 85,
    icon: "search-check",
  },
  {
    title: "Business Strategy",
    tags: ["Go-to-market", "Franchise Model", "Pitch Decks", "Segmentation"],
    percentage: 83,
    icon: "briefcase-business",
  },
];

export const experiences: ExperienceItem[] = [
  {
    year: "1 Month",
    title: "Clipzo",
    subtitle: "Social Media Handler",
    description:
      "Worked at Clipzo for one month as a Social Media Handler — managing daily social channels, content publishing, audience engagement, and creative reels.",
  },
  {
    year: "2026",
    title: "Freelance Projects",
    subtitle: "The Practice",
    description:
      "Applying everything learned — market research, SEO strategy, brand positioning, and content creation — to real client and self-initiated projects.",
  },
  {
    year: "Sep 2025–Now",
    title: "Zephyr Technologies",
    subtitle: "The Program",
    description:
      "Multi-Disciplinary Technology & Business Program — SEO, SEM, paid ads, content marketing, SWOT, PESTEL, branding, and real-world brand analysis.",
  },
  {
    year: "2022–2024",
    title: "PUC Education",
    subtitle: "The Foundation",
    description:
      "Business Studies, Economics, Accountancy, and Statistics — building the analytical mindset behind every campaign, research project, and creative decision.",
  },
];

export const defaultVideoShowcase: VideoExperienceItem[] = Array.from(
  { length: TOTAL_VIDEO_SLOTS },
  (_, index) => {
    const slotNumber = index + 1;
    const number = String(slotNumber).padStart(2, "0");

    return {
      id: `video-${number}`,
      slotNumber,
      title: `Video ${number}`,
      category:
        slotNumber % 3 === 0
          ? "Brand Reel"
          : slotNumber % 3 === 1
            ? "Cinematic Edit"
            : "Content Cut",
      src: `/videos/video-${number}.mp4`,
      fileName: `video-${number}.mp4`,
      caption: "Upload an MP4 file directly in the MP4 Video Database Studio or drop into public/videos.",
      isPublished: true,
      fromDb: false,
    };
  },
);

export const projects: ProjectItem[] = [
  {
    id: "organic-skincare",
    name: "Organic Skincare Brand",
    category: "Market Research · SWOT · PESTEL",
    stack: ["Market Research", "SWOT Analysis", "PESTEL Analysis", "Buyer Persona", "Segmentation"],
    description:
      "Full business and marketing analysis of an organic skincare brand. The global organic skincare market was valued at ~$10.5B in 2022 and is projected to reach ~$21B by 2030, growing at 8–10% annually.",
    result:
      "Delivered complete SWOT, PESTEL, consumer behavior study, demographic-psychographic-behavioral segmentation, competitive analysis, distribution strategy, and a buyer persona (Nisha Verma – Conscious Skincare Seeker).",
    accentFrom: "#06b6d4",
    accentTo: "#3b82f6",
    mockLabel: "Organic skincare market research deck",
    details: [
      "Identified key consumer drivers: sensitive skin, allergy concerns, chemical-free positioning, and safety-first buying behavior.",
      "SWOT: Strengths — fully organic; Weaknesses — higher cost, shorter shelf life; Opportunities — DNA-based allergy testing; Threats — big brands copying organic claims.",
      "PESTEL covered political regulations, economic pricing sensitivity, social wellness trends, technological e-commerce growth, environmental sustainability, and legal ethical claims.",
      "Segmentation across demographic, geographic, psychographic, and behavioral dimensions. Distribution mapped to Amazon, Flipkart, and medical stores.",
      "Buyer persona: Nisha Verma — goals, challenges, buying triggers, and brand attraction strategies fully documented.",
    ],
  },
  {
    id: "apple-iphone",
    name: "Apple iPhone – Brand Study",
    category: "SWOT · PESTEL · Competitive Analysis",
    stack: ["SWOT Analysis", "PESTEL Analysis", "Brand Strategy", "Competitive Research"],
    description:
      "In-depth analysis of Apple iPhone as a global premium brand — examining its competitive positioning, regulatory environment, and strategic opportunities in emerging markets.",
    result:
      "Produced a comprehensive SWOT and PESTEL framework identifying Apple's key strengths (ecosystem, loyalty, security) and strategic threats (Android competition, foldables, antitrust pressure).",
    accentFrom: "#8b5cf6",
    accentTo: "#d946ef",
    mockLabel: "Apple brand strategy analysis",
    details: [
      "SWOT Strengths: Brand reputation, iOS ecosystem integration, privacy-first security, and fierce customer loyalty.",
      "Weaknesses: Limited customization, premium pricing, battery life concerns, and expensive repairs.",
      "Opportunities: 5G network expansion, financing options to reduce entry barrier, and untapped emerging markets.",
      "Threats: Android competition, rise of foldable devices, and global regulatory/antitrust scrutiny.",
      "PESTEL covered trade policies, inflation sensitivity, digital lifestyle trends, AI/AR chip innovation, recycling programs, and consumer protection laws.",
    ],
  },
  {
    id: "luxury-perfume",
    name: "Luxury Perfume Brand",
    category: "Market Research · SWOT · PESTEL · Persona",
    stack: ["Market Research", "SWOT Analysis", "PESTEL Analysis", "Buyer Persona", "Distribution Strategy"],
    description:
      "Complete research study on the luxury perfume industry. Global market valued between USD 47–52 billion in 2024 and projected to exceed USD 75–84 billion — growing at 6–7% annually.",
    result:
      "Delivered market sizing, consumer psychology study, competitive analysis, SWOT, PESTEL, distribution strategy (flagship physical stores in major cities), and buyer persona (Rajiv Malhotra – Prestige Enthusiast).",
    accentFrom: "#ec4899",
    accentTo: "#f43f5e",
    mockLabel: "Luxury perfume market research deck",
    details: [
      "Key consumer motivators: status signaling, fragrance longevity, exclusivity, and identity expression.",
      "Opportunity identified: customizable luxury perfumes and Tier-2 city expansion for affordable luxury positioning.",
      "SWOT: Strengths — brand image and loyalty; Weaknesses — high pricing, limited accessibility; Threats — strong established competitors and trust barriers for new entrants.",
      "PESTEL analysis covering prestige regulations, economic luxury sensitivity, social aspirational trends, tech in customization, environmental sustainability, and legal fragrance standards.",
      "Buyer persona: Rajiv Malhotra — lifestyle, purchase behavior, goals, challenges, and brand attraction strategies.",
    ],
  },
  {
    id: "shoe-segmentation",
    name: "Affordable Footwear Brand",
    category: "Market Segmentation Strategy",
    stack: ["Demographic Segmentation", "Psychographic Segmentation", "Geographic Segmentation", "Behavioral Segmentation"],
    description:
      "Market segmentation and targeting strategy for an affordable everyday shoe brand, mapping the full consumer landscape across demographic, psychographic, geographic, and behavioral dimensions.",
    result:
      "Produced an actionable segmentation framework with product-to-segment mapping across school, office, and daily-wear categories — aligned with regional preferences, affordable pricing, and loyalty program design.",
    accentFrom: "#14b8a6",
    accentTo: "#06b6d4",
    mockLabel: "Footwear segmentation strategy",
    details: [
      "Demographic segmentation: age, gender, income level, occupation, and education level.",
      "Psychographic segmentation: interests, values, lifestyle, and purchase motivations.",
      "Geographic segmentation: local, regional, and climate-based product adaptations.",
      "Behavioral segmentation: purchase history, brand loyalty, and usage frequency.",
      "Strategy emphasized customization, regional preference mapping, affordable pricing tiers, and occupation-based product offerings (school, office, daily wear).",
    ],
  },
  {
    id: "laundry-seo",
    name: "3C Laundry – SEO & Keyword Strategy",
    category: "SEO · Keyword Research · Content Planning",
    stack: ["SEO Strategy", "Keyword Research", "Search Intent Mapping", "SERP Analysis", "Content Planning"],
    description:
      "Complete SEO and keyword research strategy for 3C – Cloth Cleaning Centre, a laundry and dry-cleaning business. Covers the full keyword lifecycle from seed lists to page-level mapping and performance tracking.",
    result:
      "Delivered a structured keyword cluster map covering 9 service categories, search intent groupings (transactional, commercial, informational, navigational), SERP analysis, keyword-to-page mapping, and a content + tracking plan.",
    accentFrom: "#f59e0b",
    accentTo: "#eab308",
    mockLabel: "SEO strategy and keyword map",
    details: [
      "Built seed keyword lists from business goals and audience research, then grouped by intent: transactional (book now), commercial (best dry cleaners), informational (how laundry pickup works), navigational (3C near me).",
      "Keyword clusters: Laundry Near Me · Dry Cleaning · Wash & Fold · Machine Sales · Machine Service · Ironing Services · Commercial Laundry · Specialty Cleaning · Competitor Brands.",
      "Conducted SERP analysis to understand ranking difficulty, snippet opportunities, and competitive content gaps.",
      "Mapped keywords to landing pages, service pages, and blog content — aligned to the buyer journey.",
      "Defined tracking and measurement strategy using rank monitoring, organic traffic KPIs, and conversion optimization.",
    ],
  },
];

export const marqueePrimary = [
  "Digital Marketing",
  "Web Development",
  "Brand Strategy",
  "Videography",
  "SEO",
  "Content Creation",
];

export const marqueeSecondary = [
  "Photoshop",
  "Social Media",
  "Analytics",
  "Photoshop",
  "Social Media",
  "Analytics",
];
