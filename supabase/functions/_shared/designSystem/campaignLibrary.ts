export interface CampaignDefinition {
  id: string;
  title: string;
  description: string;
  tone: string;
  exampleHeadlines: string[];
  exampleCtas: string[];
  captionDirection: string;
  postTypeSequence: string[];
}

const DEFAULT_SEQUENCE = [
  "showcase",
  "price-list",
  "review",
  "tip",
  "add-ons",
  "availability",
  "urgency",
];

export const campaigns: CampaignDefinition[] = [
  {
    id: "bookings-booster",
    title: "Bookings Booster",
    description:
      "Fill the diary with general bookings by showing services, trust, and making it easy to book.",
    tone: "Confident, welcoming, professional nail salon.",
    exampleHeadlines: [
      "This week's nails",
      "Our most booked sets",
      "Book your next set",
      "Nails you'll love",
    ],
    exampleCtas: ["Book via link in bio", "DM to book", "Tap to book"],
    captionDirection:
      "Encourage regular bookings, show popular services, remind clients how easy it is to book.",
    postTypeSequence: [...DEFAULT_SEQUENCE],
  },
  {
    id: "cancellation-rescue",
    title: "Cancellation Rescue",
    description: "Fill last-minute gaps quickly without sounding desperate.",
    tone: "Calm urgency, friendly, helpful.",
    exampleHeadlines: ["Cancellations today", "Last slots this week", "Appointments available"],
    exampleCtas: ["DM to grab it", "Tap to book now", "Message to secure"],
    captionDirection: "Focus on limited availability, quick action, and easy booking.",
    postTypeSequence: [
      "urgency",
      "availability",
      "tip",
      "review",
      "price-list",
      "tip",
      "urgency",
    ],
  },
  {
    id: "new-client-week",
    title: "New Client Week",
    description: "Attract new clients by introducing services, showing results, and building trust.",
    tone: "Welcoming, reassuring, professional.",
    exampleHeadlines: ["New clients welcome", "Your first set starts here", "Find your new nail tech"],
    exampleCtas: ["Book your first appointment", "Tap to book", "DM to start"],
    captionDirection: "Introduce services, show proof of work, and encourage first-time bookings.",
    postTypeSequence: ["showcase", "tip", "price-list", "review", "tip", "add-ons", "urgency"],
  },
  {
    id: "valentines",
    title: "Valentines",
    description: "Promote valentines nail sets and drive bookings before the date.",
    tone: "Fun, stylish, seasonal but still premium.",
    exampleHeadlines: [
      "Valentines nails",
      "Love your nails this Valentines",
      "Valentines sets are here",
    ],
    exampleCtas: [
      "Book before it's full",
      "Tap to book your valentines set",
      "DM to secure your slot",
    ],
    captionDirection: "Focus on themed nails, limited time, and booking before the date.",
    postTypeSequence: ["showcase", "tip", "tip", "price-list", "review", "tip", "urgency"],
  },
];

