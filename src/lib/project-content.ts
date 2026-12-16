export type CaseStudy = {
  overview: string;
  role: string;
  stack: string[];
  features: string[];
  /** How the system is put together: layers, data model, integrations */
  architecture?: string[];
  /** A short, real excerpt from the repo */
  code?: { title: string; lang: string; snippet: string };
  learnings: string;
  /** Planned improvements */
  next?: string[];
};

// Keys are lower-case repo names (lookup is case-insensitive)
export const projectContent: Record<string, CaseStudy> = {
  "warehouse-order-system": {
    overview:
      "A backend system for managing articles, stock levels and customer orders, built in Java with Spring Boot. The focus is a clean REST API, a relational data model with JPA, scheduled background jobs and automated tests running in CI against a real PostgreSQL database.",
    role: "Backend Developer (solo project)",
    stack: [
      "Java 21",
      "Spring Boot 4",
      "Spring Data JPA / Hibernate",
      "Jakarta Validation",
      "PostgreSQL 16",
      "Docker Compose",
      "JUnit 5",
      "MockMvc",
      "Maven",
      "GitHub Actions",
    ],
    features: [
      "REST API with full CRUD for articles, stock, orders and order lines",
      "Relational data model: Order → OrderLine (one-to-many with cascade and orphan removal), Stock → Article",
      "Order lifecycle modelled as an enum: NEW → PROCESSING → SHIPPED → DELIVERED / CANCELLED",
      "Scheduled job (@Scheduled) that reports stock status and logs a warning when an article drops below 5 units",
      "Correct HTTP semantics: 404 for missing resources, 204 on delete",
      "Integration tests with @SpringBootTest and MockMvc that hit the real API and database",
    ],
    architecture: [
      "Layered Spring architecture: @RestController → Spring Data JPA repository → PostgreSQL",
      "Entities mapped with JPA annotations (@Entity, @OneToMany, @Enumerated) and the schema managed by Hibernate",
      "PostgreSQL runs in Docker Compose locally, so the whole environment starts with one command",
      "GitHub Actions spins up a PostgreSQL 16 service container, sets up JDK 21 with Maven caching and runs ./mvnw test on every push and pull request",
    ],
    code: {
      title: "Scheduled stock report (LagerRapportJob.java)",
      lang: "java",
      snippet: `@Scheduled(fixedRate = 30000)
public void korRapport() {
    log.info("Stock report: {} stock entries", lagerRepository.count());
    lagerRepository.findAll().forEach(lager -> {
        if (lager.getAntal() != null && lager.getAntal() < 5) {
            log.warn("Low stock for article {}: only {} left",
                    lager.getArtikel().getId(), lager.getAntal());
        }
    });
}`,
    },
    learnings:
      "Getting the JPA relationships right, especially cascading and orphan removal between orders and order lines, taught me how Hibernate actually manages entity state. Running the tests against a real PostgreSQL instance in CI, instead of an in-memory database, caught differences I would otherwise only have found in production.",
    next: [
      "Introduce a service layer and DTOs so entities aren't exposed directly in the API",
      "Spring Security with JWT authentication and role-based access",
      "Flyway migrations instead of Hibernate's ddl-auto",
      "OpenAPI/Swagger documentation and global exception handling with @ControllerAdvice",
      "Testcontainers for fully isolated integration tests",
    ],
  },

  "washify": {
    overview:
      "A booking system for a mobile car wash. Customers choose a wash package, date, time and address, and get a confirmation email. Staff log in to an admin dashboard to manage incoming bookings. I took it from idea to a deployed, working product on my own.",
    role: "Full-Stack Developer (solo project)",
    stack: [
      "Next.js 16 (App Router)",
      "React 19",
      "TypeScript",
      "Supabase (PostgreSQL)",
      "Zod",
      "React Hook Form",
      "bcrypt",
      "Resend + React Email",
      "Tailwind CSS",
      "shadcn/ui (Radix)",
    ],
    features: [
      "Booking flow with wash packages, date, time and service address",
      "Type-safe validation with Zod: Swedish postal codes, phone numbers and no bookings in the past",
      "Relational data model: customers, service packages and bookings with a status lifecycle (pending → confirmed → completed / cancelled)",
      "Admin login with bcrypt-hashed passwords and an admin dashboard for managing bookings",
      "Branded HTML confirmation emails built as React components and sent through Resend",
      "Light and dark theme",
    ],
    architecture: [
      "Next.js App Router with API route handlers acting as the backend (admin auth, email sending)",
      "Supabase PostgreSQL with typed models in TypeScript shared between frontend and API",
      "One Zod schema drives both form validation and the TypeScript types (z.infer), so they can't drift apart",
      "Deployed on Vercel",
    ],
    code: {
      title: "Booking validation schema (booking-form.tsx)",
      lang: "ts",
      snippet: `const bookingSchema = z.object({
  servicePackageId: z.string().min(1, "Välj ett tvättpaket"),
  email: z.string().email("Ogiltig e-postadress"),
  phone: z.string().regex(/^[0-9+\\s-]{10,}$/, "Ogiltigt telefonnummer"),
  postalCode: z.string()
    .transform((val) => val.replace(/\\s/g, ""))
    .refine((val) => /^\\d{5}$/.test(val), "Ogiltigt postnummer (5 siffror)"),
  bookingDate: z.string().refine((date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return new Date(date) >= today;
  }, "Du kan inte välja ett datum som har passerat"),
});`,
    },
    learnings:
      "Designing the data model before the UI made everything else easier. Letting one Zod schema be the single source of truth for validation and types removed a whole class of bugs, and building the admin login myself taught me why passwords must be hashed and why login errors should never reveal whether an email exists.",
    next: [
      "Move booking creation to a server-side endpoint with Supabase Row Level Security",
      "Session-based admin auth with HTTP-only cookies",
      "Availability check so two customers can't book the same time slot",
      "A Spring Boot version of the booking API to compare the two stacks",
    ],
  },

  "sveabyggpartnerab": {
    overview:
      "A professional website for Svea Byggpartner AB, a Swedish construction company. A real client project: I designed and built the site and delivered it to production.",
    role: "Full-Stack Developer & Designer (client project)",
    stack: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "Server Actions",
      "Resend",
      "Framer Motion",
      "Tailwind CSS",
      "Vercel",
    ],
    features: [
      "Service catalogue covering façade, roofing, masonry, carpentry, extensions and outdoor work",
      "Project gallery with video clips of real jobs and a lightbox viewer",
      "Contact form built on a Next.js Server Action that emails enquiries straight to the company",
      "Input is length-limited and HTML-escaped on the server before it's put into the email",
      "SEO: sitemap, robots.txt, dynamic Open Graph image and Google Search Console verification",
      "Cookie consent banner and privacy-friendly analytics",
    ],
    architecture: [
      "Next.js App Router with the contact form handled by a Server Action, so there's no separate API to maintain",
      "Media served as optimised video from the public folder, deployed on Vercel's edge network",
      "Built with an AI-assisted workflow: project conventions are written down in AGENTS.md so AI coding agents follow the same rules as I do",
    ],
    learnings:
      "Working with a real client meant turning loose ideas into concrete requirements, giving regular updates and making decisions with the business in mind, not just the code.",
  },

  "portfolio": {
    overview:
      "This site. A developer portfolio that pulls live project data from GitHub and includes an AI assistant that answers visitors' questions about me, my skills and my projects in real time.",
    role: "Full-Stack Developer & Designer",
    stack: [
      "Next.js 16 (App Router)",
      "React 19",
      "TypeScript",
      "Tailwind CSS 4",
      "Framer Motion",
      "Groq API (LLM)",
      "GitHub REST API",
      "Resend",
      "Vercel",
    ],
    features: [
      "AI assistant powered by a large language model (gpt-oss-120b on Groq) with answers streamed token by token",
      "Retrieval of live context: the assistant's knowledge of my projects is fetched from the GitHub API on every request, so it never goes stale",
      "Prompt-injection hardening: strict system prompt, role validation, message length limits and capped conversation history",
      "Per-IP rate limiting on both the chat and the contact form",
      "The assistant links straight to pages on the site, and replies in the visitor's language",
      "Live GitHub integration with caching (ISR), plus a fallback if the API token is rejected",
      "Case study pages, 3D project carousel and PDF preview of my CV and diploma",
    ],
    architecture: [
      "Next.js route handler streams the model's response through a ReadableStream to the client",
      "The system prompt is built per request from static facts plus live GitHub data (a simple form of RAG)",
      "Client renders a safe subset of markdown: only site paths and https links become clickable",
      "An evaluation script runs a fixed set of questions, including jailbreak attempts, to check prompt changes",
    ],
    code: {
      title: "Streaming the AI reply (api/chat/route.ts)",
      lang: "ts",
      snippet: `const stream = await groq.chat.completions.create({
  model: "openai/gpt-oss-120b",
  messages: [{ role: "system", content: await buildSystemPrompt() }, ...messages],
  temperature: 0.3,
  stream: true,
});

const body = new ReadableStream({
  async start(controller) {
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) controller.enqueue(encoder.encode(text));
    }
    controller.close();
  },
});`,
    },
    learnings:
      "Building the assistant taught me that the hard part of an LLM feature isn't calling the API, it's everything around it: keeping the model grounded in facts, defending against prompt injection, limiting abuse and testing behaviour that isn't deterministic.",
    next: [
      "Shared rate limiting with Redis instead of per-instance memory",
      "Embeddings-based search over case studies and the CV for more precise answers",
    ],
  },

  "books-solution": {
    overview:
      "Full-stack book management application with JWT authentication, allowing users to browse books and save favourite quotes.",
    role: "Full-Stack Developer",
    stack: ["Angular 20", ".NET 9 API", "C#", "JWT", "Bootstrap", "TypeScript"],
    features: [
      "JWT authentication with protected routes",
      "CRUD operations for book management",
      "Separate 'My Quotes' section for personal collections",
      "Dark/light mode toggle",
      "Responsive design with mobile optimisation",
    ],
    learnings:
      "Gained experience in Angular dependency injection, .NET Minimal APIs, and implementing secure authentication flows with JWT tokens.",
  },

  "wordle": {
    overview:
      "Word guessing game clone with real-time feedback, timer, and persistent high score system using server-side rendering.",
    role: "Full-Stack Developer",
    stack: ["React", "Node.js", "Express", "MongoDB", "EJS"],
    features: [
      "Color-coded letter feedback system",
      "Timer and attempt counter",
      "Server-rendered high score leaderboard",
      "Deterministic testing with mocked randomization",
      "Responsive design for all screen sizes",
    ],
    learnings:
      "Learned how to create engaging game mechanics, implement server-side rendering for dynamic content, and write comprehensive tests for game logic.",
  },

  "escape-rooms": {
    overview:
      "Responsive website redesign for a hacker-themed escape room company, focusing on UX improvements and smooth animations.",
    role: "Frontend Developer & UX Designer",
    stack: ["HTML5", "CSS3", "JavaScript", "Git Collaboration"],
    features: [
      "Responsive design with mobile-first approach",
      "Smooth scroll animations and hover effects",
      "Improved accessibility and semantic HTML",
      "Cross-browser compatibility",
      "Team collaboration with Git version control",
    ],
    learnings:
      "Enhanced my CSS animation skills, learned effective team collaboration workflows, and improved understanding of responsive design principles across devices.",
  },

  "jans-todo-list": {
    overview:
      "Clean and intuitive todo application with drag-and-drop functionality, categories, and local storage persistence.",
    role: "Frontend Developer",
    stack: ["React", "TypeScript", "CSS Modules", "Local Storage API"],
    features: [
      "Drag-and-drop task reorganization",
      "Category-based task organization",
      "Local storage data persistence",
      "Clean, minimalist UI design",
      "Keyboard shortcuts for power users",
    ],
    learnings:
      "Mastered React state management for complex UI interactions, implemented smooth drag-and-drop functionality, and created responsive layouts with CSS Grid.",
  },
};

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return projectContent[slug.toLowerCase()];
}

// Fallback content if project not found
export function getDefaultContent(repo: { description?: string | null; language?: string | null }): CaseStudy {
  return {
    overview: repo.description || "A project demonstrating modern web development practices.",
    role: "Developer",
    stack: repo.language ? [repo.language] : ["Various technologies"],
    features: [
      "Modern web development practices",
      "Clean code architecture",
      "Responsive design implementation",
    ],
    learnings: "Gained valuable experience in software development and problem-solving through this project.",
  };
}
