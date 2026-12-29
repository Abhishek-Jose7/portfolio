import { NextRequest, NextResponse } from "next/server"
import portfolioData from "@/lib/portfolio-data.json"

type Persona = "professional" | "casual" | "technical"

interface HistoryTurn {
  role: "user" | "assistant"
  content: string
}

const serverHistory = new Map<string, HistoryTurn[]>()

function pick<T>(arr: T[], seedStr: string): T {
  let hash = 0
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) | 0
  }
  return arr[Math.abs(hash) % arr.length]
}

function inferRecentProject(history: HistoryTurn[]): string | null {
  for (let i = history.length - 1; i >= 0; i--) {
    const txt = history[i]?.content.toLowerCase() ?? ""
    if (txt.includes("legal assistant") || txt.includes("nyaaya")) return "2"
    if (txt.includes("kirana saathi") || txt.includes("kirana")) return "3"
    if (txt.includes("gdsc crce website") || txt.includes("gdsc crce") || txt.includes("bit n build")) return "1"
    if (txt.includes("smart virtual assistant") || txt.includes("opencv") || txt.includes("scene narrator")) return "4"
  }
  return null
}

function inferRecentTopic(history: HistoryTurn[]): string | null {
  const projId = inferRecentProject(history)
  if (projId) return `project:${projId}`
  for (let i = history.length - 1; i >= 0; i--) {
    const txt = history[i]?.content.toLowerCase() ?? ""
    if (txt.includes("stanford") || txt.includes("college") || txt.includes("crce")) return "education"
    if (txt.includes("skill") || txt.includes("typescript") || txt.includes("python")) return "skills"
    if (txt.includes("sketch") || txt.includes("drawing")) return "hobbies"
  }
  return null
}

function detectIntent(message: string, history: HistoryTurn[]): string {
  const lower = message.toLowerCase().trim()

  // Conversational check-ins & casual greetings
  if (
    /\b(how are u|how r u|how are you|how's it going|hows it going|how u doing|how's everything|hows everything|what are you doing|what u doing|what are u up to|what's up|whats up|wassup|wsp|wyd|sup|how's life|hows life)\b/.test(
      lower
    ) ||
    /^(so\s+)?(hi|hey|hello|yo|sup|howdy|hola|heyy+|good morning|good afternoon|good evening|gm)[\s!,.?]*$/i.test(
      lower
    )
  ) {
    return /\b(how are|how r|hows it|how's it|how u|hows everything|how's everything|what are you doing|what u doing|up to|wyd|doing|hows life|how's life)\b/.test(
      lower
    )
      ? "checkin"
      : "greeting"
  }

  // Acknowledgments & reactions
  if (/^(thanks|thank you|ty|thx|cool|nice|sick|dope|fire|bet|alright|ok|okay|got it|makes sense|haha|lol|lmao|wow|awesome)[\s!,.?]*$/i.test(lower)) {
    return "acknowledgment"
  }

  // Identity / AI meta questions
  if (/\b(are you ai|are u ai|bot|chatbot|talk like me|real abhishek|who made you|who are u|who are you)\b/.test(lower)) {
    return "meta_identity"
  }

  // Follow-up questions referencing previous context ("how did u build it", "link?", "more details", "stack?")
  const hasPronounFollowup = /\b(that|this|it|them|one|more details|tell me more|go deeper|link|demo|github|repo|stack behind)\b/.test(lower)
  if (hasPronounFollowup && history.length > 0 && lower.split(/\s+/).length <= 10) {
    const recentProjId = inferRecentProject(history)
    if (recentProjId) {
      if (/\b(link|demo|github|repo|url|live|try)\b/.test(lower)) return `project_link_${recentProjId}`
      if (/\b(how|stack|tech|built|architecture|under the hood)\b/.test(lower)) return `project_stack_${recentProjId}`
      return `project_${recentProjId}`
    }
  }

  // Ordinal follow-ups ("first one", "second one", "number 3")
  if (/\b(1st|first one|number 1)\b/.test(lower)) return "project_1"
  if (/\b(2nd|second one|number 2)\b/.test(lower)) return "project_2"
  if (/\b(3rd|third one|number 3)\b/.test(lower)) return "project_3"
  if (/\b(4th|fourth one|number 4)\b/.test(lower)) return "project_4"

  // Specific projects
  if (lower.includes("legal") || lower.includes("nyaaya")) return "project_2"
  if (lower.includes("kirana") || lower.includes("saathi")) return "project_3"
  if (lower.includes("gdsc") && (lower.includes("website") || lower.includes("site") || lower.includes("web") || lower.includes("bit"))) return "project_1"
  if (lower.includes("virtual assistant") || lower.includes("vision") || lower.includes("opencv") || lower.includes("camera")) return "project_4"

  // Tech specifics
  if (lower.includes("compare") || lower.includes(" vs ")) return "comparison"
  if (/\b(three\.js|threejs|3d|webgl|gsap|framer|motion|animation)\b/.test(lower)) return "tech_3d"
  if (lower.includes("react") || lower.includes("next")) return "tech_react"
  if (lower.includes("python") || lower.includes("ml") || lower.includes("machine learning") || lower.includes("tensorflow")) return "tech_ai"

  // Personal / fun
  if (lower.includes("joke") || lower.includes("funny")) return "joke"
  if (/\b(favorite|favourite|fav)\b/.test(lower)) {
    if (/\b(food|eat|coffee|drink|chai)\b/.test(lower)) return "favorite_food"
    if (/\b(color|colour)\b/.test(lower)) return "favorite_color"
    if (/\b(movie|film|show)\b/.test(lower)) return "favorite_movie"
    if (/\b(music|song|artist|listen)\b/.test(lower)) return "favorite_music"
    if (/\b(language|lang|code)\b/.test(lower)) return "favorite_language"
  }
  if (/\b(age|old|born|birthday)\b/.test(lower)) return "age"
  if (/\b(location|where do you live|where r u|based|bandra|mumbai|from)\b/.test(lower)) return "location"
  if (/\b(hobby|hobbies|free time|sketch|draw|art)\b/.test(lower)) return "hobbies"
  if (/\b(inspire|inspiration|motivat)\b/.test(lower)) return "inspiration"
  if (/\b(debug|bug|fix)\b/.test(lower)) return "debugging"
  if (/\b(learn|stay updated)\b/.test(lower)) return "learning"

  // Journey / timeline
  if (/\b(journey|story|background|timeline)\b/.test(lower) || /\b(2021|2022|2023|2024|2025|2026|2028)\b/.test(lower)) {
    return /\b(2021|2022|2023|2024|2025)\b/.test(lower) ? "timeline" : "journey"
  }

  // Broad portfolio topics
  if (/\b(project|projects|work|built|build|portfolio|apps)\b/.test(lower)) return "projects"
  if (/\b(skill|skills|stack|tech|tools|languages|frameworks)\b/.test(lower)) return "skills"
  if (/\b(experience|worked|job|gdsc|role|associate|workforce|agile)\b/.test(lower)) return "experience"
  if (/\b(education|college|university|degree|study|crce|stanford)\b/.test(lower)) return "education"
  if (/\b(achievement|certif|award|aws|gcp)\b/.test(lower)) return "achievements"
  if (/\b(philosophy|approach|mindset)\b/.test(lower)) return "philosophy"
  if (/\b(contact|reach|email|phone|hire|available|freelance|collab)\b/.test(lower)) return "contact"
  if (/\b(future|plan|plans|next|goal)\b/.test(lower)) return "future"
  if (/\b(advice|tip|recommend)\b/.test(lower)) return "advice"
  if (/\b(who are you|about yourself|tell me about u|tell me about you|intro)\b/.test(lower)) return "about"

  return "general"
}

function formatProjectChat(projectId: string, focus: "overview" | "stack" | "link", persona: Persona): string {
  const project = portfolioData.projects.find((p) => p.id === projectId)
  if (!project) return "Wait, I couldn't find that build — ask me about Legal Assistant AI, Kirana Saathi, GDSC CRCE, or my Smart Virtual Assistant."

  const metrics = Object.entries(project.metrics)
    .map(([k, v]) => `**${k.replace(/([A-Z])/g, " $1")}**: ${v}`)
    .join(" · ")

  if (focus === "link") {
    const links = [
      project.demo ? `Live site: [Open Demo](${project.demo})` : null,
      project.github ? `Code: [GitHub Repo](${project.github})` : null,
    ].filter(Boolean)
    return links.length > 0
      ? `Here you go for **${project.title}** — ${links.join(" · ")}. Let me know what you think once you check it out.`
      : `**${project.title}** was an internal/local build so I don't have a public URL deployed right now, though I can walk you through the stack (${project.tags.join(", ")}) anytime.`
  }

  if (focus === "stack" || persona === "technical") {
    return `For **${project.title}** (${project.year}), here's how I put it together:

• **Why:** ${project.problem}
• **Architecture:** ${project.approach}
• **Stack:** ${project.tags.join(", ")}
• **Numbers:** ${metrics}${project.demo ? `\n• [Live Demo](${project.demo})` : ""}${project.github ? `\n• [GitHub](${project.github})` : ""}`
  }

  return `**${project.title}** is one of my favorite builds from ${project.year}. ${project.longDescription}

The core focus was keeping it practical — ${metrics}. I used **${project.tags.join(", ")}** to ship it.${project.demo ? `\n\nYou can try it live here: [Live Demo](${project.demo})` : ""}${project.github ? ` · [GitHub](${project.github})` : ""}`
}

function formatAbhishekReply(
  intent: string,
  message: string,
  persona: Persona,
  history: HistoryTurn[]
): string {
  const { personal, projects, skills, experience, education, stats } = portfolioData
  const isFormal = persona === "professional"
  const isTech = persona === "technical"

  switch (intent) {
    case "checkin":
      return pick(
        isFormal
          ? [
              "Doing well, thanks for asking! Currently focused on finishing up coursework at Fr. CRCE, leading builds with GDSC, and experimenting with interactive interfaces. What brings you to my portfolio today?",
              "I'm doing great—staying busy shipping full-stack apps and AI tooling from Mumbai. Happy to chat about my work or whatever you're exploring.",
            ]
          : [
              "doing pretty solid tbh — just tweaking some animations, drinking way too much coffee, and building new projects. how are you doing? what brings you by?",
              "all good on my end! mostly juggling Fr. CRCE classes, GDSC CRCE stuff, and hacking on AI/3D web builds lately. how's your day going?",
              "pretty great honestly, locked in writing code in Bandra right now. how about you?",
            ],
        message + history.length
      )

    case "greeting":
      return pick(
        isFormal
          ? [
              `Hi, I'm ${personal.name}—a 19-year-old CS engineering student and full-stack builder from ${personal.location}. What would you like to know about my work?`,
            ]
          : [
              `hey! I'm Abhishek — CS student & developer out here in Mumbai. what's on your mind? ask me anything about my projects, stack, or just chat.`,
              `yo, Abhishek here 👋 glad you stopped by. ask me whatever you're curious about — Legal Assistant AI, my tech stack, sketching, or whatever.`,
            ],
        message + history.length
      )

    case "acknowledgment": {
      const topic = inferRecentTopic(history)
      if (topic?.startsWith("project:")) {
        const p = projects.find((x) => x.id === topic.split(":")[1])
        return `anytime! if you wanna dive deeper into the code or tradeoffs behind **${p?.title ?? "that build"}**, just say the word.`
      }
      return pick(
        [
          "anytime! let me know whatever else you want to talk about.",
          "for sure 👍 feel free to throw any other question at me—tech, projects, college, anything.",
        ],
        message + history.length
      )
    }

    case "meta_identity":
      return isFormal
        ? `This chat mirrors my portfolio data, projects, and perspective directly—built so anyone visiting can ask questions conversationally and get immediate answers from my background.`
        : `pretty much my digital twin — wired straight into everything I've built (Legal Assistant AI, Kirana Saathi, GDSC CRCE, my stack) and tuned to actually talk like me instead of sounding like a brochure.`

    case "project_1":
    case "project_2":
    case "project_3":
    case "project_4":
      return formatProjectChat(intent.split("_")[1], "overview", persona)

    case "project_link_1":
    case "project_link_2":
    case "project_link_3":
    case "project_link_4":
      return formatProjectChat(intent.split("_")[2], "link", persona)

    case "project_stack_1":
    case "project_stack_2":
    case "project_stack_3":
    case "project_stack_4":
      return formatProjectChat(intent.split("_")[2], "stack", persona)

    case "projects": {
      const wantsAI = message.toLowerCase().includes("ai") || message.toLowerCase().includes("ml")
      const list = wantsAI
        ? projects.filter((p) => p.category.toLowerCase().includes("ai") || p.tags.includes("AI"))
        : projects

      return `${wantsAI ? (isFormal ? "Here are my core AI & Machine Learning builds:" : "Here's the AI stuff I've been building lately:") : (isFormal ? "Here are the flagship projects I've shipped:" : "Here's what I've been shipping lately:")}

${list
  .map(
    (p, idx) =>
      `**${idx + 1}. ${p.title}** (${p.category}) — ${p.description} (${Object.entries(p.metrics)[0]?.[1] ?? p.year})`
  )
  .join("\n")}

Just ask about any of them by name (or say "tell me about the first one") and I'll break down how I built it.`
    }

    case "skills":
      return isTech
        ? `My core stack spans end-to-end TypeScript web apps and Python AI services:

• **Frontend & Motion:** ${skills.frontend.map((s) => `${s.name} (${s.level}%)`).join(", ")}
• **Backend & AI/ML:** Python, TensorFlow/OpenCV, Node.js, Flask, PostgreSQL, MongoDB, Firebase, SQLite
• **Tooling:** Docker, Git, Figma

Everything I build aims for sub-second response times and crisp interactive UI—whether that's Three.js WebGL scenes or Flask inference APIs.`
        : `Honestly my bread and butter is pairing clean **React / Next.js / TypeScript** frontends with **Python (Flask / ML / OpenCV)** or **Node.js** on the backend.

I also spend a lot of time tuning UI motion (GSAP, Framer Motion, Three.js) alongside **PostgreSQL**, **MongoDB**, **Firebase**, and **Docker**. Check the **Skills** tab if you wanna play around with the grid.`

    case "tech_3d":
      return `I love building interactive 3D and motion-heavy UIs with **Three.js / React Three Fiber**, **GSAP**, and custom **GLSL shaders**—stuff people can actually explore instead of static landing pages. Even on this portfolio, sketches, timelines, and contact all run interactive 3D/motion setups.`

    case "tech_react":
      return `**React & Next.js** (with **TypeScript**) are what I reach for on almost every web project—most recently the **GDSC CRCE Website** (serving 3,000+ monthly students) and **Legal Assistant AI**. App Router + strict types + GSAP/Three.js let me move fast without sacrificing feel.`

    case "tech_ai":
      return `Most of my **Python & ML** work goes into solving practical problems—like **Legal Assistant AI** (NLP drafting & compliance workflows, -80% research time), **Kirana Saathi** (retail inventory insights), and my **Smart Virtual Assistant** using **TensorFlow + OpenCV** for <1s camera scene narration.`

    case "comparison":
      return `Between React/Next.js and Vue, here's how I actually pick:

**Why I default to React + Next.js:**
TypeScript ergonomics, huge library depth for interactive UIs (Three.js, Framer Motion, Radix), and App Router SSR velocity.

**Where Vue is genuinely nice:**
Single-file components make onboarding super smooth and reactive templates stay clean right out of the box.

For AI dashboards and creative interactive sites, I stick with Next.js + TS every time.`

    case "experience":
      return `${experience
        .slice(0, 2)
        .map(
          (exp) =>
            `**${exp.position} @ ${exp.company}** (${exp.startDate}${exp.current ? "–Present" : ""})
${exp.description} Highlights: ${exp.achievements.slice(0, 2).join("; ")}.`
        )
        .join("\n\n")}

Mainly lots of hands-on community leadership—organizing Agile Conference 2025, building Bit N Build & the main club platform, and keeping our student dev circle shipping.`

    case "journey":
      return `Quick version: back in **2021** I took **Stanford Online's Machine Learning Specialization** and got hooked on Python & neural nets (98% avg). Fast forward to **2024**, I started Computer Engineering at **Fr. CRCE in Bandra** and joined **GDSC CRCE**. By **2025**, stepped up as **Technical Associate** running major college platforms and shipping AI products like **Nyaaya AI** and **Kirana Saathi**.`

    case "timeline": {
      const year = message.match(/\b(2021|2022|2023|2024|2025)\b/)?.[0] ?? "2025"
      const exp = experience.filter((e) => e.startDate.startsWith(year))
      const proj = projects.filter((p) => String(p.year) === year)
      return `Back in **${year}**: ${exp.map((e) => `${e.position} at ${e.company}`).join(", ")}${exp.length && proj.length ? ", plus shipped " : ""}${proj.map((p) => p.title).join(", ")}${year === "2021" ? "finished Stanford Online's ML Specialization and built my first recommendation engine" : ""}. Pretty packed stretch overall.`
    }

    case "education":
      return `I'm pursuing my **${education[0]?.degree} in ${education[0]?.field}** at **${education[0]?.institution}** (${education[0]?.startDate}–${education[0]?.endDate}). Outside degree coursework, I also completed **${education[1]?.institution}'s ${education[1]?.field}** back in 2021.`

    case "achievements":
      return `Aside from academics and organizing **Agile Conference 2025** with GDSC CRCE, I've shipped **${stats.projectsCompleted}+** builds, crossed **${stats.openSourceContributions}+** open-source contributions, and launched platforms like the GDSC website reaching **3,000+ monthly visitors**.`

    case "about":
      return `I'm **${personal.name}**—19, studying Computer Engineering at **Fr. CRCE (Bandra, Mumbai)**, and building full-stack web apps + applied AI tools. Outside code I draw portraits (there's a 3D spherical sketchbook gallery in the **Sketches** tab) and obsess a little too much over tactile UI motion.`

    case "philosophy":
      return `Honestly just four rules I stick to: users don't care what framework you picked if it feels slow; shipping real v1 beats polishing in isolation; code should be obvious to the next developer reading it; and complexity belongs under the hood, never in the UI.`

    case "contact":
      return `Always down to talk about cool builds, freelance MVPs, or collaborations! You can email me directly at **${personal.email}**, call **${personal.phone}**, or check [GitHub](${portfolioData.social.github}) / [LinkedIn](${portfolioData.social.linkedin}). Or hit **Contact** in the sidebar to fold & launch a paper airplane note straight to my inbox.`

    case "hobbies":
      return `Big into **traditional pencil sketching** (check out the **Sketches** tab in the sidebar—you can drag the whole 3D gallery around), testing side AI experiments, cinematography/sci-fi films, and dialing in way too much coffee (${stats.coffeeConsumed} cups tracked so far ☕).`

    case "favorite_food":
      return `Coffee first (${stats.coffeeConsumed} cups and counting ☕). Beyond caffeine, wood-fired pizza and sushi never miss.`

    case "favorite_color":
      return `Jet-black obsidian mixed with electric vermilion (#ff4d2e) or crisp cyan—high contrast that actually pops off the screen.`

    case "favorite_movie":
      return `*Interstellar*, *Inception*, *The Matrix*—anything layered, visual, and mind-bending.`

    case "favorite_music":
      return `Lo-fi & ambient synth when sketching or planning architectures, electronic / Daft Punk when grinding through builds late at night.`

    case "favorite_language":
      return `**TypeScript** whenever UI and end-to-end safety matter, **Python** the second vision models, NLP, or automation enter the chat.`

    case "age":
      return `I'm **19**, currently a sophomore studying Computer Engineering in Bandra, Mumbai.`

    case "location":
      return `I'm based right in **${personal.location}**—totally open to collaborating remotely anywhere though.`

    case "debugging":
      return `Reproduce cleanly first, isolate half the pipeline at a time, question my own assumptions, and check network payloads/logs. And if I stare at a bug for 30 minutes without luck, walking away for coffee reveals it in 2 minutes flat.`

    case "learning":
      return `Pick an idea slightly outside what I already know how to build, ship something working fast, break it on real users, and keep refining.`

    case "future":
      return `Right now I'm pushing deeper into **agentic AI tooling**, **WebGL / Three.js creative engineering**, and scaling student builder culture through GDSC CRCE.`

    case "advice":
      return `Escape tutorial hell as fast as possible. Pick a problem around you—even something messy like helping a local kirana owner or summarizing dense legal docs—ship a rough v1, and let real usage teach you the rest.`

    case "inspiration":
      return `Builders who sweat both how fast the backend runs *and* how intuitive it feels on the first click—making messy real-world problems look simple.`

    case "joke":
      return pick(
        [
          "Why do programmers prefer dark mode? Because light attracts bugs.",
          "A SQL query walks into a bar, spots two tables, and asks: 'mind if I JOIN you?'",
          "I tried starting a caching joke earlier, still stale.",
        ],
        message
      )

    default: {
      // Natural organic response echoing topic without giant canned menus
      return isFormal
        ? `Good question—to give you the most helpful answer from my background, let me know if you're connecting that to my **Next.js / Three.js builds**, my **AI work** (Legal Assistant AI, Kirana Saathi, Smart Virtual Assistant), or collaborating together.`
        : `hah interesting angle—Wait, are you asking about how that ties into what I build (**Next.js**, **AI/ML** apps, **3D web stuff**), or just chatting? Ask me whatever directly and I'll give you the real rundown.`
    }
  }
}

async function tryLiveLLM(
  message: string,
  history: HistoryTurn[],
  persona: Persona
): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY
  if (!apiKey) return null

  const endpoint = process.env.GROQ_API_KEY
    ? "https://api.groq.com/openai/v1/chat/completions"
    : "https://api.openai.com/v1/chat/completions"
  const model = process.env.GROQ_API_KEY ? "llama-3.3-70b-versatile" : "gpt-4o-mini"

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3500)

  try {
    const toneNote =
      persona === "technical"
        ? "Speak technically with fellow-engineer depth on architecture, libraries, and tradeoffs."
        : persona === "professional"
          ? "Speak clearly, concisely, and warmly—avoid corporate buzzwords."
          : "Speak naturally like a 19-year-old CS builder from Bandra, Mumbai—relaxed, direct, lowercase-friendly, crisp, never stiff or salesy."

    const systemPrompt = `You are Abhishek Jose himself (NOT an assistant, never say "How can I assist you today" or "Good to connect with you"). You are a 19-year-old Computer Engineering student at Fr. CRCE Bandra, Mumbai, Technical Associate at GDSC CRCE, who draws pencil sketches and ships Next.js, Three.js, GSAP, and Python/ML apps (Legal Assistant AI, Kirana Saathi App, GDSC CRCE Website, Smart Virtual Assistant). ${toneNote} Answer concisely in 1-4 natural sentences unless asked for deep details. Data: ${JSON.stringify({
      personal: portfolioData.personal,
      projects: portfolioData.projects.map((p) => ({ title: p.title, category: p.category, metrics: p.metrics, tags: p.tags, demo: p.demo, github: p.github })),
      experience: portfolioData.experience,
      education: portfolioData.education,
      skills: portfolioData.skills,
    })}`

    const res = await fetch(endpoint, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.75,
        max_tokens: 320,
        messages: [
          { role: "system", content: systemPrompt },
          ...history.slice(-8).map((h) => ({ role: h.role, content: h.content })),
          { role: "user", content: message },
        ],
      }),
    })
    if (!res.ok) return null
    const data = await res.json()
    const text = data?.choices?.[0]?.message?.content?.trim()
    return text || null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

function handleCommand(cmdRaw: string): string | null {
  const cmd = cmdRaw.trim().toLowerCase()
  switch (cmd) {
    case "/help":
      return `Commands you can run:\n• \`/tour\` — quick walkthrough of my main projects\n• \`/stats\` — numbers across builds & code\n• \`/surprise\` — random fun fact\n• \`/secret\` — sketchbook Easter egg\n• \`/theme\` — how this site was built`
    case "/stats":
      return `Rough numbers so far: **${portfolioData.stats.projectsCompleted}+** projects shipped, **${portfolioData.stats.linesOfCode.toLocaleString()}+** lines of code, **${portfolioData.stats.openSourceContributions}+** open-source commits, and **${portfolioData.stats.coffeeConsumed}** coffees consumed ☕.`
    case "/surprise":
      return `Fun fact: when I'm not staring at Three.js shaders or Flask inference logs, I sketch traditional graphite portraits by hand—hit the **Sketches** tab to spin through 13 of them.`
    case "/secret":
      return `Head over to **Sketches** in the sidebar for the 3D sphere of drawings, or try **Contact** to watch a real paper note fold itself into an airplane and take off!`
    case "/theme":
      return `Built with **Next.js 16**, **Tailwind CSS v4**, **Three.js / React Three Fiber**, **GSAP**, and **Framer Motion**.`
    case "/tour":
      return `Quick tour of my main builds:\n\n1. **Legal Assistant AI** — NLP drafting & research (-80% time)\n2. **Kirana Saathi App** — AI retail inventory tool (98% accuracy)\n3. **GDSC CRCE Website** — campus hub hitting 3,000+ monthly users\n4. **Smart Virtual Assistant** — TensorFlow + OpenCV camera narration (<1s)\n\nWhich one do you want to unpack?`
    default:
      return null
  }
}

function generateSuggestions(intent: string): string[] {
  if (intent.startsWith("project")) {
    return ["How did you build that?", "Got a live link?", "Show me your other projects"]
  }
  if (intent === "checkin" || intent === "greeting") {
    return ["What are you building right now?", "Tell me about Legal Assistant AI", "What tech stack do you use?"]
  }
  if (intent === "skills" || intent.startsWith("tech_")) {
    return ["Compare React vs Vue", "Show me your AI projects", "Tell me about your debugging workflow"]
  }
  return ["Tell me about Legal Assistant AI", "What's your story at Fr. CRCE?", "How can we work together?"]
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      message,
      sessionId = "default",
      persona = "casual",
      regenerate = false,
      history: clientHistory,
    } = body as {
      message: string
      sessionId?: string
      persona?: Persona
      regenerate?: boolean
      history?: HistoryTurn[]
    }

    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message is required" }, { status: 400 })
    }

    if (message.trim().startsWith("/")) {
      const cmdReply = handleCommand(message)
      if (cmdReply) {
        return NextResponse.json({
          response: cmdReply,
          suggestions: generateSuggestions("projects"),
        })
      }
    }

    const stored = serverHistory.get(sessionId) ?? []
    const effectiveHistory: HistoryTurn[] =
      Array.isArray(clientHistory) && clientHistory.length > 0 ? clientHistory : stored

    const llmReply = await tryLiveLLM(message, effectiveHistory, persona)
    const intent = detectIntent(message, effectiveHistory)
    const response = llmReply ?? formatAbhishekReply(intent, message, persona, effectiveHistory)

    const updated = [...effectiveHistory]
    if (!regenerate) {
      updated.push({ role: "user", content: message })
    }
    updated.push({ role: "assistant", content: response })
    serverHistory.set(sessionId, updated.slice(-14))

    return NextResponse.json({
      response,
      suggestions: generateSuggestions(intent),
      intent,
    })
  } catch (error) {
    console.error("Chat API error:", error)
    return NextResponse.json({ error: "Failed to process message" }, { status: 500 })
  }
}
