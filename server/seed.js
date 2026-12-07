import { hashPassword } from "./security.js";

export const DOMAINS = [
  {
    id: "fullstack",
    code: "01",
    name: "Full-Stack Web Development",
    shortName: "Full-Stack",
    stack: ["HTML / CSS / JS", "React & Vite", "Node.js & Express", "GitHub Pages"],
    summary: "Design responsive websites, personal portfolios, interactive resume apps, and full-stack web deliverables."
  },
  {
    id: "ai-cv",
    code: "02",
    name: "AI & Computer Vision",
    shortName: "AI & Vision",
    stack: ["Web UI + AI", "TensorFlow.js", "Vision Demos", "GitHub Pages"],
    summary: "Build clean web interfaces for AI/CV tools, interactive portfolio showcases, and resume-ready ML demos."
  },
  {
    id: "mobile",
    code: "03",
    name: "Mobile App Development",
    shortName: "Mobile Apps",
    stack: ["Mobile-First Web", "PWA / Android", "Responsive UI", "GitHub Pages"],
    summary: "Craft mobile-first web apps, responsive portfolios, and resume-ready cross-platform product showcases."
  },
  {
    id: "ui-ux",
    code: "04",
    name: "UI/UX & Motion Design",
    shortName: "UI/UX & Motion",
    stack: ["Brand & UI", "CSS & SVG Motion", "Editorial Layout", "GitHub Pages"],
    summary: "Design expressive editorial websites, personal portfolios, resume builders, and motion-rich web experiences."
  }
];

const EXTRA_TOPICS = [
  "Interactive Product Landing Page",
  "Minimalist Agency Showcase Site",
  "Developer Documentation Microsite",
  "SaaS Pricing & Feature Comparison UI",
  "Event & Conference Schedule Hub",
  "Restaurant / Cafe Menu & Booking Web App",
  "Photography & Editorial Grid Gallery",
  "Open-Source Package Showcase Page"
];


function buildProjectCatalog() {
  const catalog = [];
  const memberThemes = [
    { track: 1, domainId: "fullstack", focus: "SaaS & Engineering" },
    { track: 2, domainId: "ai-cv", focus: "AI & Smart Tools" },
    { track: 3, domainId: "mobile", focus: "Mobile-First & PWA" },
    { track: 4, domainId: "ui-ux", focus: "Editorial & Motion" },
    { track: 5, domainId: "fullstack", focus: "E-Commerce & FinTech" },
    { track: 6, domainId: "ui-ux", focus: "Interactive Brand & Studio" }
  ];

  for (const m of memberThemes) {
    const coreFour = [
      {
        week: 1,
        category: "Portfolio Website",
        title: `Week 01: Personal Portfolio Website (${m.focus})`,
        target: `Design and code your personal portfolio website in your project folder, push to GitHub, and deploy live on GitHub Pages.`,
        requirements: [
          `Create a dedicated project folder (week-01-portfolio) with index.html, style.css, and script.js.`,
          `Build a Hero section introducing yourself, your Wildarion ${m.focus} focus, and a clear call-to-action.`,
          `Add an About & Skills section highlighting your core technical stack and tools.`,
          `Include a Projects Showcase grid (3+ cards) and a working Contact / Social Links footer.`,
          `Ensure full mobile responsiveness (<= 700px), push to GitHub, and enable GitHub Pages.`
        ],
        deliverable: "Live GitHub Pages portfolio + GitHub repository"
      },
      {
        week: 2,
        category: "Resume Building",
        title: `Week 02: Interactive Resume & CV Website (${m.focus})`,
        target: `Build a clean, print-ready & interactive web resume tailored to ${m.focus} roles with live section navigation.`,
        requirements: [
          `Create a clean two-column or editorial resume layout inside your week-02-resume project folder.`,
          `Include Education, Experience / Internship, Technical Skills, and Certifications sections.`,
          `Add interactive section filtering or a "Print / Save as PDF" button using CSS @media print rules.`,
          `Link your Week 01 Portfolio URL directly inside your Resume header.`,
          `Push to GitHub and deploy live on GitHub Pages.`
        ],
        deliverable: "GitHub Pages resume site + GitHub repository"
      },
      {
        week: 3,
        category: "Resume Project 01",
        title: `Week 03: ${m.focus} — Case Study & Dashboard UI`,
        target: `Create an easy, resume-worthy ${m.focus} web application with clean responsive alignment and interactive state.`,
        requirements: [
          `Build a focused ${m.focus} mini-app or interactive dashboard inside your week-03-project folder.`,
          `Implement at least 2 interactive features (e.g., live search/filter, state persistence in localStorage, or dynamic charts/cards).`,
          `Add a clean README.md explaining the problem solved, tech stack, and screenshots.`,
          `Feature this project as a live card on your Week 01 Portfolio and Week 02 Resume.`,
          `Push to GitHub and deploy live on GitHub Pages.`
        ],
        deliverable: "Deployed GitHub Pages demo + GitHub repository"
      },
      {
        week: 4,
        category: "Resume Project 02",
        title: `Week 04: ${m.focus} — Capstone Web Experience`,
        target: `Build your signature ${m.focus} capstone website to feature at the top of your resume and portfolio.`,
        requirements: [
          `Design and build a polished ${m.focus} capstone web application inside your week-04-capstone folder.`,
          `Include smooth micro-interactions, accessible keyboard navigation, and zero-overlap mobile layout.`,
          `Validate all user inputs cleanly and handle empty/error states gracefully.`,
          `Update your Portfolio and Resume with the final Capstone live link.`,
          `Push to GitHub and deploy live on GitHub Pages.`
        ],
        deliverable: "Deployed GitHub Pages capstone + GitHub repository"
      }
    ];

    coreFour.forEach((item, idx) => {
      catalog.push({
        id: `prj-t${m.track}-w${idx + 1}`,
        trackNumber: m.track,
        domainId: m.domainId,
        weekNumber: item.week,
        assignedDefault: true,
        category: item.category,
        title: item.title,
        target: item.target,
        requirements: item.requirements,
        deliverable: item.deliverable
      });
    });

    EXTRA_TOPICS.forEach((topic, idx) => {
      catalog.push({
        id: `prj-t${m.track}-x${idx + 1}`,
        trackNumber: m.track,
        domainId: m.domainId,
        weekNumber: (idx % 4) + 1,
        assignedDefault: false,
        category: "Resume Project",
        title: `${topic} (${m.focus})`,
        target: `Build a responsive ${topic.toLowerCase()} in your project folder tailored to ${m.focus} and deploy on GitHub Pages.`,
        deliverable: "GitHub Pages link + GitHub repository"
      });
    });
  }

  return catalog; // 6 * 12 = 72 projects
}

export const INITIAL_CREDENTIALS_MANIFEST = [
  {
    role: "admin",
    internCode: "WLD-ADMIN-01",
    username: "wildarion_admin",
    password: "Wld@Admin#2026!",
    fullName: "Wildarion Program Director",
    email: "admin@wildarion.in",
    phone: "+91-9000000001",
    domainId: "fullstack",
    trackNumber: 0
  },
  {
    role: "user",
    internCode: "WLA2612SR",
    username: "WLA2612SR",
    password: "Sivakumar@119$",
    fullName: "SIVAKUMAR V",
    email: "",
    phone: "",
    domainId: "ui-ux",
    trackNumber: 6
  },
  {
    role: "user",
    internCode: "WLA2613SN",
    username: "WLA2613SN",
    password: "Sarvesh@118$",
    fullName: "SARVESH MARAN M",
    email: "",
    phone: "",
    domainId: "ui-ux",
    trackNumber: 1
  },
  {
    role: "user",
    internCode: "WLA2614SM",
    username: "WLA2614SM",
    password: "Sanjay@116$",
    fullName: "SANJAYRAM CK",
    email: "",
    phone: "",
    domainId: "mobile",
    trackNumber: 5
  },
  {
    role: "user",
    internCode: "WLA2616NR",
    username: "WLA2616NR",
    password: "Navin@115$",
    fullName: "S. NAVIN KUMAR",
    email: "",
    phone: "",
    domainId: "ui-ux",
    trackNumber: 1
  },
  {
    role: "user",
    internCode: "WLA2611AA",
    username: "WLA2611AA",
    password: "Arul@115$",
    fullName: "ARUL LINTA A",
    email: "",
    phone: "",
    domainId: "mobile",
    trackNumber: 1
  },
  {
    role: "user",
    internCode: "WLA2615AA",
    username: "WLA2615AA",
    password: "Aasikka@113$",
    fullName: "AASIKKA S",
    email: "",
    phone: "",
    domainId: "fullstack",
    trackNumber: 3
  },
  {
    role: "user",
    internCode: "WLA2617SH",
    username: "WLA2617SH",
    password: "Sarvesh@112$",
    fullName: "SARVESH S",
    email: "",
    phone: "",
    domainId: "fullstack",
    trackNumber: 2
  },
  {
    role: "user",
    internCode: "WLA2617SH",
    username: "WLA2617SH",
    password: "Prabu@112$",
    fullName: "PRABHU SARAVANAN",
    email: "",
    phone: "",
    domainId: "fullstack",
    trackNumber: 3
  },
  {
    role: "user",
    internCode: "WLA2619KK",
    username: "WLA2619KK",
    password: "Kavusik@120$",
    fullName: "B.KAVUSIK",
    email: "",
    phone: "",
    domainId: "ui-ux",
    trackNumber: 5
  },
  {
    role: "user",
    internCode: "WLA2620SP",
    username: "WLA2620SP",
    password: "Saran@122$",
    fullName: "SARANDEEP M",
    email: "",
    phone: "",
    domainId: "ui-ux",
    trackNumber: 6
  }
];

export function createInitialDatabase() {
  const projects = buildProjectCatalog();

  const users = INITIAL_CREDENTIALS_MANIFEST.map((entry, idx) => {
    const { salt, hash } = hashPassword(entry.password);
    const assignedProjectIds =
      entry.role === "user"
        ? projects
            .filter((p) => p.trackNumber === entry.trackNumber && p.assignedDefault)
            .sort((a, b) => a.weekNumber - b.weekNumber)
            .map((p) => p.id)
        : [];
      
    return {
      id: entry.role === "admin" ? "usr_admin_1" : `usr_intern_${idx}`,
      internCode: entry.internCode,
      username: entry.username,
      fullName: entry.fullName,
      email: entry.email,
      phone: entry.phone,
      role: entry.role,
      domainId: entry.domainId,
      trackNumber: entry.trackNumber,
      assignedProjectIds,
      projectSubmissions: {},
      uploadedFiles: [],
      certificate: {
        approvedByAdmin: false,
        approvedAt: null,
        claimed: false,
        claimedAt: null,
        certificateId: null,
        deliveries: { email: false, whatsapp: false, web: false }
      },
      salt,
      passwordHash: hash,
      createdAt: "2026-11-06T00:00:00+05:30"
    };
  });

  return {
    domains: DOMAINS,
    projects,
    users,
    deliveryLogs: []
  };
}
