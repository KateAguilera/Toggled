export type FirstRunTourStep = {
  id: string;
  target: string;
  interaction: "next" | "click";
  eyebrow?: string;
  title: string;
  body: string;
  resolveTarget?: () => HTMLElement | null;
};

export const FIRST_RUN_TOUR_STEPS: FirstRunTourStep[] = [
  {
    id: "home-hero",
    target: '[data-tour="home-hero"]',
    interaction: "next",
    eyebrow: "You're all set",
    title: "This is your recipe home",
    body: "Every month we highlight a recipe that fits the season. It's the easiest place to start — one tap and you'll get a batch of on-brand posts.",
  },
  {
    id: "home-first-card",
    target: '[data-tour="home-first-card"]',
    interaction: "next",
    title: "Browse ready-made ideas",
    body: "Scroll through recipes for different moments — seasonal promos, evergreen content, and more. Each one becomes a full set of posts and captions in your style.",
  },
  {
    id: "home-generate-bar",
    target: '[data-tour="home-float-bar"]',
    interaction: "next",
    title: "Or describe your own idea",
    body: 'Have something specific in mind? Type it here anytime — like "soft launch for gel extensions" — and hit Generate.',
  },
  {
    id: "nav-brand",
    target: '[data-tour="nav-brand"]',
    interaction: "click",
    title: "Quick peek at your brand",
    body: "Everything we make uses your Brand DNA — colours, logo, voice, and photos. Tap brand up here to see it (and change it whenever you like).",
  },
  {
    id: "brand-header",
    target: '[data-tour="brand-header"]',
    interaction: "next",
    title: "Your Brand DNA",
    body: "This is the heart of your content. Toggled reads it every time we generate a recipe, so your posts always feel like you.",
  },
  {
    id: "brand-colours",
    target: '[data-tour="brand-colours"]',
    interaction: "next",
    title: "Look and feel",
    body: "Your colours, logo, and fonts live here. Update them anytime — your recipes will pick up the changes automatically.",
  },
  {
    id: "brand-images-tab",
    target: '[data-tour="brand-images-tab"]',
    interaction: "next",
    title: "Your photos",
    body: "Switch to Images when you want to add photos of your nail work, style references, or logo assets. Nail photos become post imagery; references guide style.",
  },
  {
    id: "nav-recipes",
    target: '[data-tour="nav-recipes"]',
    interaction: "click",
    title: "Ready to create?",
    body: "Tap recipes to head back — then pick one to generate your first posts.",
  },
  {
    id: "home-recipe-cta",
    target: '[data-tour="home-hero-cta"]',
    interaction: "click",
    title: "Let's make your first recipe",
    body: "Tap Activate recipe (or any recipe card below) — we'll build your posts in a few seconds.",
  },
];

export const FIRST_RUN_TOUR_STEP_COUNT = FIRST_RUN_TOUR_STEPS.length;
