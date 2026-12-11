// Chandu Jakkula — single source of truth (src/data/portfolio.ts).
// Honesty rule: every claim below is backed by the attached resume PDF.
// Nothing is invented; no fabricated metrics, performance claims, test counts, or
// work experience appear anywhere in the portfolio.

export const profile = {
  name: "Chandu Jakkula",
  initials: "CJ",
  watermark: ["CHANDU", "JAKKULA"] as const,
  role: "Java Backend Developer",
  location: "Karimnagar, Telangana, India",
  headline: "Java Backend Developer building REST APIs with Spring Boot.",
  valueStatement:
    "CS undergraduate in Karimnagar, Telangana building database-driven backend systems with Java, Spring Boot, Spring Data JPA, and MySQL — focused on layered architecture, DTO mapping, input validation, and structured exception handling.",
  email: "jakkulachandu88@gmail.com",
  phone: "+91 79819 91145",
  phoneHref: "tel:+917981991145",
  links: {
    github: "https://github.com/chandu278",
    linkedin: "https://www.linkedin.com/in/chandu-jakkula",
    resume: "/resume.pdf",
  },
  // TODO: Update with final deployed production URL once live on Vercel.
  canonicalUrl: "https://chandu-jakkula.vercel.app",
  mcpServerName: "chandu-jakkula-portfolio",
  openTo: "Seeking a Backend Developer Internship or Entry-Level Java Developer role",
  portrait: "/chandu.webp",
  portraitAlt: "Portrait of Chandu Jakkula, Java Backend Developer",
} as const;

export const heroContent = {
  headlineLine1: ["Java", "Backend", "Developer"] as const,
  headlineLine2: ["building", "REST", "APIs", "with", "Spring", "Boot."] as const,
  headlineEmphasisWord: "Boot.",
  rotatorPhrases: [
    "REST APIs with Spring Boot",
    "Spring Data JPA & Hibernate",
    "Layered MVC & DTO architecture",
    "MySQL schema & JDBC persistence",
    "Validation & exception handling",
  ] as const,
  tools: [
    "Java",
    "Spring Boot",
    "Spring Data JPA (Hibernate)",
    "MySQL",
    "JDBC",
    "Maven",
    "Git",
    "Postman",
  ] as const,
  primaryCtaLabel: "Explore projects",
  resumeCtaLabel: "Download resume",
  atlasCaption:
    "Backend Systems Atlas — core capabilities wired to the Java & Spring Boot projects they power. Hover a node, click a project.",
  introStrapline: "Java · Spring Boot · REST APIs · MySQL",
} as const;

export const heroWindowsContent = {
  apiSummary: {
    title: "library-management-system · scope",
    status: "resume-backed",
    rows: [
      { label: "REST APIs · Spring Boot", value: "10+ endpoints" },
      { label: "Persistence · JPA", value: "Hibernate + MySQL" },
      { label: "Input checks", value: "Jakarta Validation" },
      { label: "Error handling", value: "Global + DTOs" },
    ],
    footnote: "Scope as recorded in resume. Not a live backend run.",
  },
  layeredFlow: {
    title: "library-management-system · layers",
    status: "architecture",
    steps: [
      { label: "Controller + Validation", note: "HTTP & Jakarta checks" },
      { label: "Service", note: "business logic" },
      { label: "Mapper (Entity ↔ DTO)", note: "decoupled API JSON" },
      { label: "Repository (JPA)", note: "author/category/sort" },
      { label: "MySQL + Global Errors", note: "relational persistence" },
    ],
    footnote: "Illustration of the 6-layer Spring Boot design.",
  },
  bankingFlow: {
    title: "banking-management-system · flow",
    status: "JDBC + MySQL",
    items: [
      "Account creation",
      "Deposit",
      "Withdrawal",
      "Balance inquiry",
      "Transaction history",
      "Parameterized SQL",
    ],
    footnote: "Model / DAO / Service OOP layers with SQL-injection-safe JDBC queries.",
  },
} as const;

export const statementContent = {
  eyebrow: "What I build",
  emphasisWords: ["layered", "architecture,", "DTO", "mapping,", "validation,"] as const,
} as const;

// Proof strip — resume-backed facts only (no invented metrics or test counts).
export interface ProofMetric {
  /** numeric target for the count-up */
  end: number;
  /** formatted as shown after counting, e.g. "10+" */
  display: string;
  label: string;
  source: string;
}

export const proofMetrics: ProofMetric[] = [
  {
    end: 10,
    display: "10+",
    label: "REST APIs built",
    source: "Library Management System · Spring Boot & MySQL",
  },
  {
    end: 2,
    display: "2",
    label: "Backend projects",
    source: "Spring Boot REST system & JDBC banking app",
  },
  {
    end: 6,
    display: "6",
    label: "Spring Boot layers",
    source: "Controller · Service · Repository · DTO · Mapper · Exceptions",
  },
  {
    end: 1,
    display: "1",
    label: "Cloud certification",
    source: "Oracle Cloud Infrastructure 2025",
  },
];

export interface CaseStudy {
  contribution: string;
  decisions: string[];
  tradeoffs: string[];
}

export interface FeaturedProject extends CaseStudy {
  slug: string;
  title: string;
  problem: string;
  approach: string;
  verifiedBy: string;
  tech: string[];
  github: string;
  demo?: string;
  demoNote?: string;
  image: string;
  imageAlt: string;
}

export const featuredSection = {
  eyebrow: "02 · Featured work",
  title: "Backend systems, structured cleanly.",
  description:
    "Two database-driven Java backend projects built from scratch with layered architecture, clean persistence boundaries, and structured validation — open either case study for implementation decisions.",
} as const;

export const featuredProjects: FeaturedProject[] = [
  {
    slug: "library-management-system",
    title: "Library Management System",
    problem:
      "Managing book catalog APIs, author/category filtering, dynamic sorting, and request validation cleanly without coupling database entities to HTTP responses.",
    approach:
      "Built a Spring Boot-based Library Management System with 10+ REST APIs using Spring Data JPA (Hibernate) and MySQL, implementing the DTO pattern, entity-to-DTO mapping, Jakarta Bean Validation, search by author and category, dynamic sorting by title and price using JPA query methods, and global exception handling across a strict 6-layer architecture.",
    verifiedBy:
      "10+ REST APIs · Jakarta Bean Validation · JPA query methods · Global exception handling",
    tech: ["Spring Boot", "Spring Data JPA (Hibernate)", "MySQL", "REST API"],
    // TODO: Replace with specific Library Management System repository URL once pushed to a dedicated repo.
    github: "https://github.com/chandu278",
    // TODO: Add live demo URL if deployed; button remains hidden while undefined.
    // TODO: Replace abstract architecture diagram with a real project screenshot when ready.
    image: "/projects/library-management-system.webp",
    imageAlt:
      "Conceptual illustration of Library Management System: HTTP requests passing through Jakarta Bean Validation, Controller, Service, Entity-to-DTO Mapper, and JPA Repository into MySQL with Global Exception Handling",
    contribution:
      "Designed and implemented the complete Spring Boot backend: 10+ REST endpoints, service business logic, JPA repository query methods, entity-to-DTO mappers, Jakarta Bean Validation, and global exception handling.",
    decisions: [
      "Built 10+ REST APIs using Spring Data JPA (Hibernate) and MySQL with the DTO pattern and global exception handling.",
      "Designed entity-to-DTO mapping to cleanly decouple the persistence layer from the API layer, returning structured JSON responses for all endpoints.",
      "Applied Jakarta Bean Validation annotations for input validation so incoming HTTP requests are verified before processing.",
      "Developed search functionality (filter by author and category) and dynamic sorting by title and price using JPA query methods.",
      "Followed strict layered architecture across Controller, Service, Repository, DTO, Mapper, and Exception Handling layers for maintainable, scalable code.",
    ],
    tradeoffs: [
      "Maintaining explicit DTOs and a dedicated Mapper layer adds extra classes compared to exposing JPA entities directly, keeping API JSON contracts insulated from database schema changes.",
      "Enforcing strict separation across Controller, Service, Repository, and Exception Handling layers increases initial setup, making individual endpoints easier to reason about and extend.",
    ],
  },
  {
    slug: "banking-management-system",
    title: "Banking Management System",
    problem:
      "Handling core banking workflows — account creation, deposits, withdrawals, balance inquiry, and transaction history — safely against invalid operations and SQL injection.",
    approach:
      "Built a Java console-based Banking Management System using JDBC and MySQL with a clean Model/DAO/Service layered structure applying OOP principles (encapsulation, abstraction, separation of concerns), parameterized SQL queries via JDBC, and robust exception handling to validate transactions.",
    verifiedBy:
      "Model/DAO/Service OOP layers · Parameterized SQL via JDBC · Transaction validation & exception handling",
    tech: ["Java", "JDBC", "MySQL", "OOP", "Exception Handling"],
    // TODO: Replace with specific Banking Management System repository URL once pushed to a dedicated repo.
    github: "https://github.com/chandu278",
    // TODO: Add live demo URL if applicable; button remains hidden while undefined.
    // TODO: Replace abstract architecture diagram with a real project screenshot when ready.
    image: "/projects/banking-management-system.webp",
    imageAlt:
      "Conceptual illustration of Banking Management System: Console CLI routing through Service, OOP Model, and DAO layers with parameterized JDBC SQL queries into MySQL and transaction exception handling",
    contribution:
      "Built the Java console application end to end: OOP domain models, JDBC DAO data-access classes with parameterized SQL, service-layer transaction validation, and exception handling.",
    decisions: [
      "Implemented core banking operations — account creation, deposit, withdrawal, balance inquiry, and transaction history — using JDBC and MySQL.",
      "Architected a clean Model/DAO/Service layered structure applying OOP principles (encapsulation, abstraction, separation of concerns) for extensible, maintainable code.",
      "Implemented parameterized SQL queries via JDBC to prevent SQL injection and ensure secure, reliable database interactions.",
      "Designed robust exception handling to validate all transactions and prevent invalid operations, ensuring system stability under edge cases.",
    ],
    tradeoffs: [
      "Using plain JDBC with explicit DAO classes gives direct control over parameterized SQL queries without ORM overhead, requiring manual ResultSet mapping.",
      "Separating Model, DAO, and Service layers instead of embedding SQL in console handlers isolates business rules and database access cleanly.",
    ],
  },
];

export interface CompactProject {
  slug: string;
  title: string;
  desc: string;
  tech: string[];
  github: string;
  verifiedBy: string;
}

// Chandu's resume lists exactly two projects, both featured above.
export const moreProjects: CompactProject[] = [];

export const bankingFlowStages = [
  "Account Creation",
  "Deposit",
  "Withdrawal",
  "Balance Inquiry",
  "Transaction History",
] as const;

export const springLayerSummary = [
  "Controller",
  "Service",
  "Repository",
  "DTO",
  "Mapper",
  "Exception Handling",
] as const;

// Engineering capabilities — each maps to real resume-backed project work.
export interface Capability {
  id: string;
  name: string;
  summary: string;
  techniques: string[];
  projects: { slug: string; title: string; note: string }[];
}

export const engineeringSection = {
  eyebrow: "03 · Engineering",
  title: "How I structure backend",
  emphasis: "systems.",
  description:
    "Five core backend engineering areas applied across my Java, Spring Boot, JDBC, and MySQL projects — from HTTP request handling down to relational persistence.",
  railNote:
    "The rail follows request flow — each capability links directly to the project where it is implemented.",
} as const;

export const capabilities: Capability[] = [
  {
    id: "apis",
    name: "REST APIs & Spring Boot",
    summary:
      "Designing structured JSON endpoints with Spring Boot, handling filtering, dynamic sorting, and clean HTTP request/response lifecycles.",
    techniques: [
      "Spring Boot",
      "REST APIs",
      "10+ Endpoints",
      "Dynamic Sorting",
      "Author & Category Search",
    ],
    projects: [
      {
        slug: "library-management-system",
        title: "Library Management System",
        note: "10+ REST APIs with author/category filtering and dynamic sorting by title and price",
      },
    ],
  },
  {
    id: "architecture",
    name: "Layered architecture & DTOs",
    summary:
      "Enforcing separation of concerns across Controller, Service, Repository/DAO, Mapper, and Model layers so persistence never leaks into API contracts.",
    techniques: [
      "Layered Architecture",
      "MVC",
      "DTO Pattern",
      "Entity-to-DTO Mapping",
      "Model / DAO / Service",
    ],
    projects: [
      {
        slug: "library-management-system",
        title: "Library Management System",
        note: "Strict Controller, Service, Repository, DTO, Mapper, and Exception Handling layers",
      },
      {
        slug: "banking-management-system",
        title: "Banking Management System",
        note: "Model/DAO/Service layered structure applying OOP encapsulation and abstraction",
      },
    ],
  },
  {
    id: "persistence",
    name: "Database & persistence",
    summary:
      "Building relational schemas and database-driven workflows in MySQL using both Spring Data JPA (Hibernate) query methods and raw JDBC.",
    techniques: [
      "MySQL",
      "Spring Data JPA (Hibernate)",
      "JPA Query Methods",
      "JDBC",
      "Schema Design",
    ],
    projects: [
      {
        slug: "library-management-system",
        title: "Library Management System",
        note: "Spring Data JPA (Hibernate) and MySQL with custom search and sorting query methods",
      },
      {
        slug: "banking-management-system",
        title: "Banking Management System",
        note: "JDBC persistence over MySQL for accounts and transaction history",
      },
    ],
  },
  {
    id: "validation",
    name: "Validation & exception handling",
    summary:
      "Verifying incoming inputs before processing, guarding SQL queries with parameterized statements, and handling edge cases through centralized exceptions.",
    techniques: [
      "Jakarta Bean Validation",
      "Global Exception Handling",
      "Parameterized SQL",
      "SQL Injection Prevention",
      "Transaction Validation",
    ],
    projects: [
      {
        slug: "library-management-system",
        title: "Library Management System",
        note: "Jakarta Bean Validation on incoming requests + global exception handling",
      },
      {
        slug: "banking-management-system",
        title: "Banking Management System",
        note: "Parameterized JDBC queries and exception handling preventing invalid transactions",
      },
    ],
  },
  {
    id: "fundamentals",
    name: "Tooling & CS fundamentals",
    summary:
      "Applying object-oriented design, data structures, and standard Java build and API testing workflows.",
    techniques: [
      "Java",
      "OOP",
      "Data Structures",
      "Maven",
      "Git & GitHub",
      "Postman",
      "IntelliJ IDEA",
    ],
    projects: [
      {
        slug: "library-management-system",
        title: "Library Management System",
        note: "Spring Boot + Maven project tested across 10+ REST endpoints",
      },
      {
        slug: "banking-management-system",
        title: "Banking Management System",
        note: "Core Java OOP principles applied across Model, DAO, and Service classes",
      },
    ],
  },
];

export const evidenceSection = {
  eyebrow: "04 · Architecture",
  title: "Request flow, laid",
  emphasis: "bare.",
  description:
    "How an HTTP request moves through the Library Management System layers, the resume-documented practices behind both systems, and a live MCP server exposing this portfolio data.",
} as const;

export interface PipelineStage {
  step: string;
  title: string;
  detail: string;
  note?: string;
  chips?: readonly string[];
}

export const pipelineIllustration = {
  title: "library-management-system · request architecture",
  subtitle: "HTTP request → validation → controller → service → mapper/DTO → JPA repository → MySQL",
  status: "architecture illustration",
  linkHref: "#project-library-management-system",
  footerNote:
    "Illustration of the documented Library Management System layered architecture — not a live backend run. Stage names come directly from the resume.",
  requestPath: [
    {
      step: "01",
      title: "HTTP Request",
      detail: "Incoming JSON payload or author/category search query across 10+ REST APIs",
    },
    {
      step: "02",
      title: "Jakarta Validation",
      detail: "Jakarta Bean Validation verifies request constraints before processing",
      note: "invalid inputs rejected early",
    },
    {
      step: "03",
      title: "Controller",
      detail: "Routes REST endpoints and delegates to the service layer",
    },
    {
      step: "04",
      title: "Service & Mapper",
      detail: "Executes business rules and performs Entity-to-DTO mapping",
      note: "decouples persistence from API JSON",
    },
  ] satisfies readonly PipelineStage[],
  persistencePath: [
    {
      step: "05",
      title: "Repository (JPA)",
      detail: "Spring Data JPA (Hibernate) query methods with dynamic title & price sorting",
      chips: ["Filter by Author", "Filter by Category", "Sort by Title", "Sort by Price"],
    },
    {
      step: "06",
      title: "MySQL & Global Errors",
      detail: "Relational storage paired with global exception handling for structured JSON responses",
      note: "consistent error contracts across all endpoints",
    },
  ] satisfies readonly PipelineStage[],
} as const;

export interface ArchitectureSpecRow {
  label: string;
  detail: string;
  value: string;
  tone: "success" | "tech";
}

export const architectureSpecReport = {
  title: "projects · documented architecture",
  subtitle: "Library Management System · Banking Management System",
  status: "resume-backed",
  rows: [
    {
      label: "REST API surface",
      detail: "Library Management System — Spring Boot & Spring Data JPA",
      value: "10+ REST APIs",
      tone: "success",
    },
    {
      label: "Layer separation",
      detail: "Controller, Service, Repository, DTO, Mapper, Exception Handling",
      value: "6 layers",
      tone: "success",
    },
    {
      label: "Request verification",
      detail: "Library Management System — incoming HTTP payloads",
      value: "Jakarta Validation",
      tone: "tech",
    },
    {
      label: "JDBC query safety",
      detail: "Banking Management System — parameterized SQL queries",
      value: "SQLi protected",
      tone: "success",
    },
    {
      label: "Console OOP design",
      detail: "Banking Management System — Model / DAO / Service structure",
      value: "OOP layered",
      tone: "tech",
    },
  ] satisfies readonly ArchitectureSpecRow[],
  layerSpecs: [
    { label: "01 · API layer", note: "10+ REST endpoints · Entity-to-DTO JSON responses" },
    { label: "02 · Query methods", note: "Spring Data JPA author/category search + title/price sort" },
    { label: "03 · JDBC DAO", note: "Parameterized SQL for account creation, deposit, withdrawal & history" },
    { label: "04 · Stability", note: "Global exception handling (Spring) + transaction validation (JDBC)" },
  ],
  summaryScope:
    "Both systems are built around strict separation of concerns, input and transaction validation, and relational MySQL persistence — without exposing raw database entities or unparameterized SQL.",
  summaryLimits:
    "These are architectural specifications recorded from the resume rather than synthetic metrics or fabricated test counts.",
} as const;

export const bannerContent = {
  eyebrow: "Interlude — the person behind the code",
  quote:
    "Clean layers. Validated inputs. Reliable SQL — the backend fundamentals I build around.",
  ctaLabel: "See education & credentials",
  ctaHref: "#experience",
} as const;

export interface ExperienceItem {
  period: string;
  role: string;
  org: string;
  link?: string;
  location: string;
  bullets: string[];
  tech: string[];
}

// Honesty rule: no work experience in resume; array remains empty.
export const experience: ExperienceItem[] = [];

export const experienceSection = {
  eyebrow: "05 · Education & credentials",
  title: "Where I study",
  emphasis: "and certify.",
  description:
    "Computer Science & Engineering undergraduate at JNTUH University College of Engineering, Manthani, focusing on Java backend engineering and relational database systems.",
  certificationsNote: "Credential details verified per Oracle Cloud Infrastructure certification record.",
} as const;

export const education = {
  school: "JNTUH University College of Engineering, Manthani",
  location: "Karimnagar, Telangana",
  degree: "B.Tech in Computer Science and Engineering",
  period: "Sept 2023 – May 2027 (Expected)",
  bullets: [] as string[],
};

export const certifications: string[] = [
  "Oracle Cloud Infrastructure 2025 Certified AI Foundations Associate — Oracle, 2025",
];

// Skills — grouped exactly as in the resume PDF.
export const skillsSection = {
  eyebrow: "06 · Skills",
  title: "Toolkit, grouped.",
  description: "Directly from my resume — backend frameworks, relational databases, architecture patterns, and core CS fundamentals.",
} as const;

export const skillGroups: Record<string, string[]> = {
  Backend: ["Java", "Spring Boot", "Spring Data JPA (Hibernate)", "REST APIs", "JDBC"],
  Database: ["MySQL", "SQL", "Schema Design"],
  Architecture: ["Layered Architecture", "MVC", "DTO Pattern", "Exception Handling"],
  Tools: ["Git", "GitHub", "Maven", "Postman", "IntelliJ IDEA"],
  "CS Fundamentals": ["Data Structures", "OOP", "Problem Solving"],
};

export const aboutSection = {
  eyebrow: "07 · About",
  title: "Backend focused,",
  emphasis: "architecture first.",
  quotePrefix: "I'm seeking a ",
  quoteEmphasis: "Backend Developer Internship or Entry-Level Java Developer role",
  quoteSuffix: " where I can contribute to reliable, database-driven backend systems.",
} as const;

export const about = {
  intro: [
    "I'm Chandu Jakkula, a Computer Science and Engineering student at JNTUH University College of Engineering, Manthani (Sept 2023 – May 2027) based in Karimnagar, Telangana, India. I build REST APIs and database-driven applications with Java, Spring Boot, Spring Data JPA (Hibernate), JDBC, and MySQL.",
    "Across my projects, I prioritize clean layered architecture — separating Controller, Service, Repository/DAO, Mapper, and Model responsibilities, applying the DTO pattern to decouple persistence from API contracts, validating requests with Jakarta Bean Validation, and guarding edge cases with structured exception handling.",
  ],
  facts: [
    { label: "Based in", value: "Karimnagar, Telangana, India" },
    { label: "Education", value: "B.Tech CSE, JNTUH UCE Manthani (Sept 2023 – May 2027)" },
    { label: "Focus", value: "Java · Spring Boot · Spring Data JPA · MySQL" },
    { label: "Status", value: "Open to Backend Developer Internship / Entry-Level Java Developer" },
  ],
};

export const contactSection = {
  eyebrow: "08 · Contact",
  title: "Let's build something",
  emphasis: "reliable.",
  careerBody:
    "Seeking a Backend Developer Internship or Entry-Level Java Developer role — Java, Spring Boot, REST APIs, and MySQL are my core stack.",
  collaborationBody:
    "Explore my projects on GitHub, inspect the portfolio's live MCP server at /mcp, or download a copy of my resume.",
} as const;

export const footerContent = {
  tagline: "Java · Spring Boot · REST APIs · MySQL.",
  copyrightYear: "2026",
} as const;

export const navLinks = [
  { label: "Home", href: "#hero" },
  { label: "Projects", href: "#work" },
  { label: "Engineering", href: "#engineering" },
  { label: "Education", href: "#experience" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
] as const;

/** MCP playground route — separate from hash nav. */
export const mcpNavLink = { label: "MCP", href: "/mcp" } as const;

export const sectionIds = [
  "hero",
  "proof",
  "work",
  "engineering",
  "experience",
  "skills",
  "about",
  "contact",
] as const;
