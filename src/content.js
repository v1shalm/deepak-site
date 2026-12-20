// All site copy lives here. Facts come from Deepak's current portfolio.
// Images are Deepak's own, copied from his current site into /public/work.
const A = '/work/';

export const person = {
  name: 'Deepak Maurya',
  role: 'Product designer and builder',
  email: 'deepshal99@gmail.com',
  linkedin: 'https://www.linkedin.com/in/deepakmaurya99/',
  city: 'Mumbai',
  timeZone: 'Asia/Kolkata',
  availability: 'Open to remote work and relocation',
};

export const cases = {
  magnifi: {
    name: 'Magnifi',
    index: '01',
    kind: 'AI video · Enterprise SaaS',
    title: 'Making live video workflows feel effortless.',
    summary:
      'I lead design for an AI-powered video platform used by sports and media teams. My focus is making complex, time-sensitive production work simpler.',
    meta: [
      ['Company', 'Sportz Interactive'],
      ['Role', 'Product Design Manager'],
      ['Dates', 'Aug 2026 to now'],
      ['Scope', 'Product leadership, AI video, design systems'],
    ],
    outcome: { value: '2', label: 'products in one shared design-system scope' },
    before: 'Many live inputs, one deadline',
    context:
      'Live production combines many inputs, real-time decisions, automated rules and publishing deadlines. My job is to make AI controllable and predictable for operators under pressure. I own product design at Magnifi and work with product managers, engineers and enterprise customers on priorities, scope and releases.',
    challenge:
      'Cut the distance between a live moment and a published clip. Operators switch streams, publish fast and configure automation, and today that means jumping between disconnected tools.',
    decisions: [
      ['Make switching streams unambiguous.', 'I designed multi-stream switching so operators always see which input is live and what happens next.'],
      ['Shorten the path to publish.', 'Quick publishing removes the decisions and steps between preparing a clip and sending it out.'],
      ['Let customers configure automation.', 'I redesigned the rules engine so customers set up automation themselves, with rule logic they can read and predict.'],
      ['Build shared foundations.', 'I am building one design-system foundation across Magnifi and FanOS, so patterns and code stay consistent.'],
    ],
    outcomes: [['2', 'products in one shared design-system scope']],
    reflection:
      'AI automation earns trust when you can see what it is doing and step in. In live production that matters more than anywhere.',
    images: [],
  },
  jove: {
    name: 'JoVE Coach',
    index: '02',
    kind: 'AI learning · Consumer',
    title: 'Turning a video library into an adaptive AI coach.',
    summary: 'An AI-powered learning experience that turns questions into structured micro-courses, making knowledge more accessible and progress more tangible.',
    meta: [
      ['Company', 'Pixeldust Technologies for JoVE'],
      ['Role', 'Senior Product Designer'],
      ['Scope', '0 to 1, AI interaction design, learning experience'],
    ],
    outcome: { value: '+27%', label: 'course completions' },
    before: 'A library of science videos',
    cover: A + 'SCr6ocwmVx5XfP39nASOQVcbYOo.webp',
    context:
      'JoVE has a large library of science videos. Its first consumer product had to do more than organise the catalogue. It had to guide each learner and adapt to what they were trying to understand. I designed the first AI Coach experience: conversation, structured learning, quizzes, progress and responsive layouts.',
    challenge:
      'Some learners arrive with one doubt, others want a full course. Two separate modes added friction. Interviews kept surfacing the same problems: browsing, choosing what to watch next, and no sense of progress.',
    decisions: [
      ['Let a question become a learning journey.', 'One adaptive flow connects a chat answer to relevant videos, quizzes and a micro-course. In beta, 42% of question-first learners continued into a micro-course.', A + 'XFaUQ7sNcJ31KRJmPM84oTjZIg.webp', 'The adaptive journey, from one question to a micro-course.'],
      ['Keep the coach conversational.', 'The chat keeps context, answers follow-ups and offers the next step, so learners never land in a list of search results.', A + 'RhGvz2VVnGkbASBUIRiZpsWMZQ.webp', 'The coach answers, then points to the next lesson.'],
      ['Make milestones, not just videos.', 'Bite-sized concepts, quizzes, progress and certificates make the path visible and give learners something to finish.', A + '4iFUkx0sa0ydG19FSS4HS3atNA.webp', 'Micro-courses with progress and certificates.'],
      ['Nudge at the right moment.', 'Prompts appear after a relevant learning event, never in the middle of one.', A + 'gQXa2y1oDRRH5VlkxNZx2GhDq3o.webp', 'A contextual nudge after a finished lesson.'],
    ],
    outcomes: [
      ['+27%', 'course completions'],
      ['3×', 'certificates earned'],
      ['+35%', 'session time'],
    ],
    reflection:
      'The breakthrough was removing the line between an answer and a course. AI should adapt the experience to your intent instead of becoming a separate mode.',
    images: [
      [A + 'W2ajuGNmPNZKhHO5zr3A2foU.webp', 'Desktop experience'],
      [A + 'Ur9dCn51muhIWmLzorp0NqLrb8A.webp', 'Product interface'],
    ],
  },
  roofdrp: {
    name: 'RoofDRP',
    index: '03',
    kind: 'B2B · Multi-sided platform',
    title: 'Turning an offline roofing business into a working platform.',
    summary:
      'A role-based system connecting agents, homeowners, contractors and administrators around a single roof-inspection and repair workflow.',
    meta: [
      ['Company', 'Pixeldust Technologies for RoofDRP'],
      ['Role', 'Senior Product Designer'],
      ['Scope', '0 to 1, service design, workflow systems'],
    ],
    outcome: { value: '~25–30%', label: 'increase in job creation completion' },
    before: 'Paper forms, phone calls and spreadsheets',
    cover: A + 'TkSc1vzENl6nf0ak3qz8JmCQE.webp',
    context:
      'Roof inspections and repairs ran on phone calls, spreadsheets and paper. I designed the product from the ground up: I talked with contractors and customers, mapped the job lifecycle, then built role-specific flows and dashboards.',
    challenge:
      'Four roles share one job and each needs a different view of it. Homeowners need reassurance, contractors need execution detail, admins need accountability. Separate flows would rebuild the offline mess.',
    decisions: [
      ['Guide customers instead of handing them a long form.', 'Step-by-step job creation explains an unfamiliar process and collects cleaner inputs.', A + 'fEYJFBr7d8iYQ4jkifVboboWphY.webp', 'Guided job creation, one step at a time.'],
      ['Move contractor matching into the product.', 'Each job goes to up to three relevant contractors, so comparing and talking stay on the platform.', A + 'jWLhpYds17bGmKo91NeyUs623M.webp', 'Contractor selection beside the job details.'],
      ['Keep one shared job record.', 'Status, messages, documents, quotes, signatures and insurance sit together, with a view tailored to each role.', A + 'Fi74XMWba8Xh1IGwF9USLmIQBw.webp', 'One job record with its documents.'],
      ['Build for execution and visibility.', 'Contractor and admin dashboards show progress and bottlenecks. Built-in signing removes offline follow-up.', A + 'ldC2iQFaUiW8Moxvn00oQ9Iy0I.webp', 'The execution dashboard.'],
    ],
    outcomes: [
      ['~25–30%', 'increase in job creation completion'],
      ['~20%', 'faster contractor turnaround'],
      ['4', 'roles in one workflow'],
    ],
    reflection:
      'Customers need clarity and reassurance before they commit to details. Organising around the shared job, instead of separate personas, cut duplicated work for the whole team.',
    images: [
      [A + 'sRNNhEkzdCNH4Zv54enWHljzI.webp', 'Desktop interface'],
      [A + '84L7b4moFjmTPD8m5OH7Jz8e4I.webp', 'Product overview'],
    ],
  },
  biowaste: {
    name: 'Biowaste',
    index: '04',
    kind: 'Operations · Web and mobile',
    title: 'One platform to run an entire medical waste operation.',
    summary:
      'A shared operating system linking admins, field drivers and healthcare customers, from pickup through compliance and billing.',
    meta: [
      ['Company', 'Biowaste, Tennessee'],
      ['Role', 'Senior Product Designer'],
      ['Year', '2026'],
      ['Scope', '0 to 1, web and mobile, service workflows'],
    ],
    outcome: { value: '6', label: 'steps from pickup to payment' },
    before: 'An outgrown third-party system',
    cover: A + '0lobpnNBZT4LiXClTyN2jopb4.webp',
    context:
      'A medical waste logistics company had outgrown its third-party system and could not pause daily regulated collection to replace it. I designed the admin portal, the client web portal and the driver app around one data backbone, with field and admin research to find the real handoffs and exceptions.',
    challenge:
      'A pickup is more than a stop on a map. Every completed stop becomes a compliance record, a manifest, a proof of delivery and a billing unit, and staff need to step in when something goes wrong.',
    decisions: [
      ['Connect three surfaces to one record.', 'Admin, client and driver views share one pickup record, so tracking, compliance and billing connect without re-entry.', A + 'jxc267lMxsQ7Z6cbbQvvkd4BUI.webp', 'Three surfaces on one pickup record.'],
      ['Turn a completed stop into an invoice.', 'Manifests and proofs of delivery get reviewed, approved and merged into a billing unit that produces the invoice.', A + 'IxEMrUbo9b8tzZjc04IRCnrE.webp', 'Billing and approvals.'],
      ['Plan routes around real exceptions.', 'Daily routing handles reordering, inventory, truck swaps and stops that cannot be serviced.', A + 'bIpwfOHSqyaubCNT6xAU1LQ9E.webp', 'Route planning with exceptions in view.'],
      ['Make the driver app work in the field.', 'Large controls, one decision per screen and visible discrepancies, for drivers in gloves at the end of a long shift.', A + 'DpemEUdAqLjr8QeHBxb35d1kSg.webp', 'The driver app.'],
    ],
    outcomes: [
      ['3', 'connected product surfaces'],
      ['1', 'shared data backbone'],
      ['6', 'steps from pickup to payment'],
    ],
    quote: ['Honestly, there were things in here we didn’t even think of. Everything sits in the right place, in a way that just makes sense. It came out better than what we’d imagined.', 'Founder, Biowaste'],
    reflection:
      'High-fidelity prototypes exposed edge cases that wireframes missed. The work started with how the business runs, not with screens.',
    images: [
      [A + 'Eajfw6Roi3P8uIfwwdGtVfLLv6w.webp', 'Admin interface'],
      [A + '5qBP8qli6ZGVTDSLB2Nm2lPQ.webp', 'Final design'],
    ],
  },
  hodge: {
    name: 'Hodge',
    index: '05',
    kind: 'Web · Visual systems',
    title: 'Make industrial engineering understandable online.',
    summary:
      'A refreshed digital experience that turns scattered technical information into a clear, product-focused website.',
    meta: [
      ['Company', 'Pixeldust Technologies for Hodge'],
      ['Role', 'Product Designer'],
      ['Scope', 'Information architecture, visual design, website build'],
    ],
    outcome: null,
    before: 'Text-heavy pages and downloadable PDFs',
    cover: A + '4D8TzPDDyqfxBaz7Kxafwwb8U4.webp',
    context:
      'Hodge builds autoclaves for healthcare, aerospace and advanced manufacturing. Its old site leaned on text-heavy pages, downloadable PDFs and weak product imagery. I reworked the information architecture, content and product presentation, and modernised the visual identity, using AI-assisted enhancement on the existing product photos.',
    challenge:
      'Buyers need to understand what each product does without opening a PDF, and still feel Hodge’s engineering legacy.',
    decisions: [
      ['Make products findable.', 'Scattered PDFs and text became structured product sections with a clear sitemap.', A + '41JeEpbeooj5JEVbyBWuPycs.webp', 'The new product architecture.'],
      ['Make technical detail scannable.', 'New layouts and messaging support scanning and keep the detail engineers need.', A + 'd5kDeJtsMhrluMKptPmLfUQ.webp', 'Technical product presentation.'],
      ['Modernise without losing the identity.', 'Better imagery and an updated visual language that keeps the company’s engineering heritage.', A + 'XtNxW6AxBz3WT1Zo5nWDO5cS7Ck.webp', 'The visual system.'],
    ],
    outcomes: [],
    outcomeNote: 'A clearer product hierarchy, structured technical content and stronger product presentation.',
    reflection:
      'Information architecture is often the highest-impact visual decision. It gives the imagery and copy a reason to exist.',
    images: [
      [A + 'U6XhrpSV1m4g7xLW0aIKA0C1wg.webp', 'Website detail'],
      [A + 'XaK0X4714zdLzNhdM5I7oYrdys.webp', 'Desktop design'],
    ],
  },
};

export const lab = [
  { name: 'Notch-so-good', tag: 'Shipped · macOS utility', body: 'A small macOS utility built around the notch. I designed and built it to fix a friction I hit every day.' },
  { name: 'Pluto', tag: 'Exploration · AI search', body: 'Bookmarks and search that make what you saved useful again.' },
  { name: 'Drumbl', tag: 'Built · Web game', body: 'A card game you can play, built to practise the craft past design files.', href: 'https://rumbl.online/' },
];

export const roles = [
  ['Sportz Interactive', 'Product Design Manager, Magnifi', 'Aug 2026 to now'],
  ['Pixeldust Technologies', 'Senior Product Designer', 'Feb 2023 to Aug 2026'],
  ['Make It Grow', 'Product Designer', 'Jul 2021 to Jan 2023'],
  ['Trustvocate', 'UI/UX Designer', 'Jul 2019 to Nov 2020'],
];
