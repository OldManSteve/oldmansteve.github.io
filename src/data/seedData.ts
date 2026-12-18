import type { ContentBlock, PortfolioData } from '../types/content';
import { createId } from '../utils/sanitize';

export const SEED_DATA: PortfolioData = {
  siteConfig: {
    id: 'main',
    displayName: 'Benjamin Liew',
    brandHandle: 'oldmansteve.github.io',
    headline: 'Cloud Architecture, Agentic AI & Pre-Sales Engineering.',
    subheadline: 'Cloud Architecture · Agentic AI & Automation · Pre-Sales Engineering',
    bio: 'GCP-certified Cloud Architect and Pre-Sales Engineer with a cybersecurity background, turning ambiguous requirements into secure, cost-conscious cloud and agentic AI solutions. Thrives in cross-functional teams — bridging executives and engineering from Terraform builds to CXO showcases.',
    location: 'Singapore',
    githubUsername: 'OldManSteve',
    linkedinUrl: 'https://www.linkedin.com/in/benjamin-liew-jing-de/',
    email: 'benjaminliew10@gmail.com',
    resumePdfUrl: './resume.pdf',
    beyondWorkEnabled: false,
    beyondWorkIntro:
      'Personal space outside work. Toggle Beyond Work visible in Studio Mode once you add entries.',
    showExpertiseMap: true,
    showSkillLens: true,
    showFeaturedProjects: false,
    showFeaturedPosts: false,
    showResumeButton: true,
    showLinkedinButton: true,
    defaultTheme: 'light',
    skillGroups: [
      {
        label: 'Cloud & Infra',
        items:
          'GCP (Cloud Run, Firestore, Cloud SQL, VPC, IAM), Terraform, Kubernetes, Docker, Azure (OpenAI, AI Search), Workspace Admin',
      },
      {
        label: 'AI & Automation',
        items:
          'Gemini Enterprise, Workspace Studio, RAG, Agentic AI / MCP, Semantic Kernel, Python RPA, UiPath, Apps Script',
      },
      {
        label: 'Programming & Frameworks',
        items:
          'Python, C, C++, C#, Java, JavaScript, SQL, R, React, Django, Redis, REST APIs, HTML/CSS',
      },
      {
        label: 'Security & Compliance',
        items:
          'CIS Benchmarks, OAuth 2.0/PKCE, DLP & Zero Trust, IM8, Cloud Security, Burp Suite, Cryptography, Forensics',
      },
      {
        label: 'Spoken Languages',
        items: 'English (Native), Mandarin (Native), Japanese (Conversational)',
      },
    ],
  },
  tabs: [
    {
      id: 'tab-recipes',
      world: 'life',
      slug: 'recipes',
      label: 'Cooking Recipes',
      description: 'Home-kitchen recipes with interactive ingredient checklists.',
      icon: 'utensils',
      enabled: true,
      order: 1,
    },
    {
      id: 'tab-games',
      world: 'life',
      slug: 'games',
      label: 'Games',
      description: 'Reviews, scores, and notes from games.',
      icon: 'gamepad',
      enabled: true,
      order: 2,
    },
    {
      id: 'tab-other',
      world: 'life',
      slug: 'other-projects',
      label: 'Other Projects',
      description: 'Personal builds and side projects.',
      icon: 'compass',
      enabled: true,
      order: 3,
    },
  ],
  experiences: [
    {
      id: 'exp-work-google',
      kind: 'work',
      title: 'Professional Cloud Architect Trainee — Skills Ignition SG Traineeship Programme',
      organization: 'Google (Google Cloud)',
      period: 'Apr 2026 — Present',
      location: 'Singapore',
      summary:
        'Hosted in APAC Pre-Sales Customer Engineering (12-month traineeship: cloud architecture, applied AI & executive enablement).',
      highlights: [
        'Cloud Security Governance Tooling (MCP App): Engineered a customer-hosted, read-only Workspace audit framework (Python, OAuth 2.0 PKCE, Cloud Identity Policy API, Admin SDK, DNS-over-HTTPS) evaluating 93% of 86 CIS v1.4.0 controls in <5 min, pairing fail-closed guardrails with a Material Design 3 deep-link dashboard and 4-tab Sheets audit exports.',
        'Executive AI Showcases & PoV Demos: Partnered with APAC marketing and sales leads under tight timelines to deliver a Cloud Run + Firestore event app (no-code CMS, QR tracking) and live F1 strategy simulator (Gemini + Apps Script) for 60 APAC CXOs across 41 accounts (94% CSAT), backing a multi-million-dollar pipeline as reusable demo IP.',
        'Zero-Trust AI Landing Zone (Terraform IaC): Co-designed an IM8-compliant GCP Agentic AI Landing Zone MVP (dual-VPC isolation, ingress, IAM baseline) in 5 weeks — resolving ambiguous requirements cross-functionally to cut setup from 4–6 weeks to ~3-min self-service.',
        'Enterprise Agentic AI Workflows: Prototyped reusable Gemini Enterprise & Workspace Studio agents, translating legacy HR flows into an autonomous verification pipeline (Gemini 2.5 Flash, Cloud SQL, RAG, SHA-256 PDF sealing) cutting turnaround from 48h to 30s.',
        'Pre-Sales Enablement & Technical Workshops: Facilitated executive go-lives, change-management sessions, and customer workshops (420+ attendees), while collaborating with regional CEs to produce global Workspace–M365 coexistence demos & solution guides.',
      ],
      tags: [
        'GCP',
        'Cloud Run',
        'Firestore',
        'Cloud SQL',
        'VPC',
        'IAM',
        'Terraform',
        'Workspace Admin',
        'Gemini Enterprise',
        'Workspace Studio',
        'RAG',
        'Agentic AI / MCP',
        'Apps Script',
        'Python',
        'CIS Benchmarks',
        'OAuth 2.0 / PKCE',
        'DLP & Zero Trust',
        'IM8',
        'Cloud Security',
      ],
      published: true,
      order: 1,
    },
    {
      id: 'exp-work-starvision',
      kind: 'work',
      title: 'Application Development Engineer (Intern)',
      organization: 'Starvision IT',
      period: 'Sep 2024 — Apr 2025',
      location: 'Singapore',
      summary:
        'Developed a full-stack AI-powered HRMS RAG chatbot on Azure, reduced cloud search and LLM costs, and modernized legacy enterprise modules.',
      highlights: [
        'RAG Chatbot & Cloud Cost Optimization: Developed a full-stack AI-powered HRMS chatbot (Azure OpenAI, Azure AI Search, Blob Storage, Semantic Kernel SDK); restructured multi-source indexes to downgrade from Standard to Basic tier (~70% search cost reduction) and introduced multi-model routing defaulting to GPT-4o-mini (94% lower LLM cost vs. GPT-4o).',
        'Modular Self-Service HR Automation: Streamlined repetitive HR policy, leave, and new-hire onboarding inquiries within a modernized UI, modularizing the chat application into a reusable component across HRMS product lines.',
        'Legacy Modernization & Developer Tooling: Decoupled legacy low-code modules from proprietary Business Object dependencies, scripted Python utilities for onboarding, issue reproduction, and debugging, and coordinated REST API integrations and UAT releases.',
      ],
      tags: [
        'Azure OpenAI',
        'Azure AI Search',
        'Blob Storage',
        'Semantic Kernel',
        'RAG',
        'Python',
        'REST APIs',
      ],
      published: true,
      order: 2,
    },
    {
      id: 'exp-work-np-cet',
      kind: 'work',
      title: 'RPA & Automation Intern → Temp Admin Support (Post-Internship Contract)',
      organization: 'Ngee Ann Polytechnic — CET Academy',
      period: 'Sep 2021 — May 2022',
      location: 'Singapore',
      summary:
        'Automated course administration and bulk report generation with Python and UiPath workflows, then retained on a 4-month post-internship contract.',
      highlights: [
        'Award-Winning RPA Automation: Automated course administration and bulk report generation with Python and UiPath workflows, earning the MOE Innergy (Statutory Board) Bronze Award 2022 for work-process innovation.',
        'Post-Internship Retention & Handover: Retained on a 4-month contract (Feb–May 2022) to maintain and enhance production RPA tools, document operational handover procedures, and assist live course operations.',
      ],
      tags: ['Python', 'Python RPA', 'UiPath'],
      published: true,
      order: 3,
    },
    {
      id: 'exp-study-sit-uog',
      kind: 'study',
      badgeLabel: 'Degree',
      title: 'B.Sc. (Hons) in Computing Science (Joint Degree Programme)',
      organization: 'Singapore Institute of Technology & University of Glasgow',
      period: 'Aug 2022 — May 2025',
      location: 'Singapore',
      summary: 'CGPA: 3.58',
      highlights: [
        'Best Overall Project, Overseas Immersion Programme (OIP 2024).',
        '3rd Place, Code Olympics 2023.',
      ],
      tags: ['Computing Science'],
      published: true,
      order: 4,
    },
    {
      id: 'exp-study-np-cdf',
      kind: 'study',
      badgeLabel: 'Diploma',
      title: 'Diploma in Cybersecurity & Digital Forensics',
      organization: 'Ngee Ann Polytechnic',
      period: 'Apr 2019 — May 2022',
      location: 'Singapore',
      summary: 'CGPA: 3.64',
      highlights: [
        'Early Admissions Exercise (EAE).',
        'Diploma Plus Certificates in Advanced Computing Mathematics & Japanese.',
      ],
      tags: ['Cybersecurity', 'Forensics'],
      published: true,
      order: 5,
    },
    {
      id: 'exp-study-certs',
      kind: 'study',
      badgeLabel: 'Certs & Awards',
      title: 'Certifications & Awards',
      organization: 'Google Cloud · Ministry of Education (MOE)',
      period: '2022 — 2026',
      location: '',
      summary: 'Industry certifications and statutory-board innovation award.',
      highlights: [
        'Google Cloud Certified — Professional Cloud Architect (2026).',
        'Associate Google Workspace Administrator (2026).',
        'MOE Innergy (Statutory Board) Award — Bronze (2022) — Automation for Mass Generation of Course Reports.',
      ],
      tags: ['GCP', 'Workspace Admin', 'Python RPA', 'UiPath'],
      published: true,
      order: 6,
    },
  ],
  // Live public repositories synced from https://github.com/OldManSteve.
  // All repos intentionally start hidden (`published: false`) so they appear greyed-out
  // in Studio Mode for editing, tagging, and curation before publishing to public/content.json.
  repos: [
    {
      id: 'gh-711713888',
      name: 'freeRTOS-car',
      fullName: 'OldManSteve/freeRTOS-car',
      description: 'Repository synced from GitHub.',
      htmlUrl: 'https://github.com/OldManSteve/freeRTOS-car',
      homepage: '',
      language: 'C',
      stars: 0,
      forks: 0,
      githubTopics: [],
      customTags: [],
      coverImage: '',
      blocks: [],
      pinned: false,
      published: false,
      order: 1,
      updatedAt: '2023-10-30',
    },
    {
      id: 'gh-687808592',
      name: 'mylab2',
      fullName: 'OldManSteve/mylab2',
      description: 'Repository synced from GitHub.',
      htmlUrl: 'https://github.com/OldManSteve/mylab2',
      homepage: '',
      language: '',
      stars: 0,
      forks: 0,
      githubTopics: [],
      customTags: [],
      coverImage: '',
      blocks: [],
      pinned: false,
      published: false,
      order: 2,
      updatedAt: '2023-09-06',
    },
    {
      id: 'gh-603710864',
      name: 'breakout_G6',
      fullName: 'OldManSteve/breakout_G6',
      description: 'Repository synced from GitHub.',
      htmlUrl: 'https://github.com/OldManSteve/breakout_G6',
      homepage: '',
      language: 'Python',
      stars: 0,
      forks: 0,
      githubTopics: [],
      customTags: [],
      coverImage: '',
      blocks: [],
      pinned: false,
      published: false,
      order: 3,
      updatedAt: '2023-02-19',
    },
    {
      id: 'gh-281372242',
      name: 'DL_Assg2',
      fullName: 'OldManSteve/DL_Assg2',
      description: 'Repository synced from GitHub.',
      htmlUrl: 'https://github.com/OldManSteve/DL_Assg2',
      homepage: '',
      language: 'Jupyter Notebook',
      stars: 0,
      forks: 0,
      githubTopics: [],
      customTags: [],
      coverImage: '',
      blocks: [],
      pinned: false,
      published: false,
      order: 4,
      updatedAt: '2020-08-23',
    },
    {
      id: 'gh-270539318',
      name: 'Testing',
      fullName: 'OldManSteve/Testing',
      description: 'DL Assg testing',
      htmlUrl: 'https://github.com/OldManSteve/Testing',
      homepage: '',
      language: 'Jupyter Notebook',
      stars: 0,
      forks: 0,
      githubTopics: [],
      customTags: [],
      coverImage: '',
      blocks: [],
      pinned: false,
      published: false,
      order: 5,
      updatedAt: '2020-06-10',
    },
  ],
  // Strictly 1-to-1 with actual resume deliverables & projects (no guessed calendar dates or sample posts).
  posts: [
    {
      id: 'post-cloud-security-governance-mcp',
      world: 'portfolio',
      tabSlug: 'blog',
      category: 'Project',
      title: 'Cloud Security Governance Tooling (MCP App)',
      subtitle:
        'Customer-hosted, read-only Workspace audit framework evaluating 93% of 86 CIS v1.4.0 controls in <5 min with a Material Design 3 dashboard and 4-tab Sheets audit exports.',
      coverImage: '',
      tags: [
        'GCP',
        'Workspace Admin',
        'Agentic AI / MCP',
        'Python',
        'CIS Benchmarks',
        'OAuth 2.0 / PKCE',
        'Cloud Security',
      ],
      featured: true,
      published: true,
      order: 1,
      createdAt: 'Apr 2026 — Present',
      updatedAt: '2026-12-18',
      blocks: [
        {
          id: 'csg-b1',
          type: 'specs',
          items: [
            { id: 'csg-s1', label: 'Role', value: 'Professional Cloud Architect Trainee · Google Cloud' },
            { id: 'csg-s2', label: 'Stack', value: 'Python · OAuth 2.0 PKCE · Cloud Identity Policy API · Admin SDK · DNS-over-HTTPS' },
            { id: 'csg-s3', label: 'Coverage', value: '93% of 86 CIS v1.4.0 controls in <5 min' },
            { id: 'csg-s4', label: 'Outputs', value: 'Material Design 3 deep-link dashboard · 4-tab Sheets audit exports' },
          ],
        },
        {
          id: 'csg-b2',
          type: 'text',
          content:
            'Engineered a **customer-hosted, read-only** Workspace audit framework (**Python**, **OAuth 2.0 PKCE**, **Cloud Identity Policy API**, **Admin SDK**, **DNS-over-HTTPS**) evaluating **93% of 86 CIS v1.4.0 controls in <5 min**, pairing fail-closed guardrails with a **Material Design 3** deep-link dashboard and **4-tab Sheets audit exports**.',
        },
      ],
    },
    {
      id: 'post-zero-trust-landing-zone',
      world: 'portfolio',
      tabSlug: 'blog',
      category: 'Project',
      title: 'Zero-Trust AI Landing Zone (Terraform IaC)',
      subtitle:
        'IM8-compliant GCP Agentic AI Landing Zone MVP (dual-VPC isolation, ingress, IAM baseline) built in 5 weeks, cutting setup from 4–6 weeks to ~3-min self-service.',
      coverImage: '',
      tags: ['GCP', 'VPC', 'IAM', 'Terraform', 'Agentic AI / MCP', 'DLP & Zero Trust', 'IM8', 'Cloud Security'],
      featured: true,
      published: true,
      order: 2,
      createdAt: 'Apr 2026 — Present',
      updatedAt: '2026-12-18',
      blocks: [
        {
          id: 'zt-b1',
          type: 'specs',
          items: [
            { id: 'zt-s1', label: 'Role', value: 'Professional Cloud Architect Trainee · Google Cloud' },
            { id: 'zt-s2', label: 'Stack', value: 'GCP · Terraform IaC · IM8 · Dual-VPC · IAM' },
            { id: 'zt-s3', label: 'Timeline', value: '5 weeks (MVP)' },
            { id: 'zt-s4', label: 'Impact', value: 'Setup cut from 4–6 weeks to ~3-min self-service' },
          ],
        },
        {
          id: 'zt-b2',
          type: 'text',
          content:
            'Co-designed an **IM8-compliant GCP Agentic AI Landing Zone MVP** (dual-VPC isolation, ingress, IAM baseline) in **5 weeks** — resolving ambiguous requirements cross-functionally to cut setup from **4–6 weeks to ~3-min self-service**.',
        },
      ],
    },
    {
      id: 'post-executive-ai-showcases',
      world: 'portfolio',
      tabSlug: 'blog',
      category: 'Project',
      title: 'Executive AI Showcases & PoV Demos',
      subtitle:
        'Cloud Run + Firestore event app (no-code CMS, QR tracking) and live F1 strategy simulator (Gemini + Apps Script) for 60 APAC CXOs across 41 accounts (94% CSAT).',
      coverImage: '',
      tags: ['GCP', 'Cloud Run', 'Firestore', 'Gemini', 'Apps Script'],
      featured: false,
      published: true,
      order: 3,
      createdAt: 'Apr 2026 — Present',
      updatedAt: '2026-12-18',
      blocks: [
        {
          id: 'ex-b1',
          type: 'specs',
          items: [
            { id: 'ex-s1', label: 'Role', value: 'Professional Cloud Architect Trainee · Google Cloud' },
            { id: 'ex-s2', label: 'Stack', value: 'Cloud Run · Firestore · Gemini · Apps Script' },
            { id: 'ex-s3', label: 'Reach', value: '60 APAC CXOs across 41 accounts (94% CSAT)' },
          ],
        },
        {
          id: 'ex-b2',
          type: 'text',
          content:
            'Partnered with APAC marketing and sales leads under tight timelines to deliver a **Cloud Run + Firestore event app** (no-code CMS, QR tracking) and **live F1 strategy simulator** (**Gemini + Apps Script**) for **60 APAC CXOs across 41 accounts (94% CSAT)**, backing a multi-million-dollar pipeline as reusable demo IP.',
        },
      ],
    },
    {
      id: 'post-enterprise-agentic-workflows',
      world: 'portfolio',
      tabSlug: 'blog',
      category: 'Project',
      title: 'Enterprise Agentic AI Workflows',
      subtitle:
        'Reusable Gemini Enterprise & Workspace Studio agents, translating legacy HR flows into an autonomous verification pipeline cutting turnaround from 48h to 30s.',
      coverImage: '',
      tags: ['GCP', 'Cloud SQL', 'Gemini Enterprise', 'Workspace Studio', 'RAG', 'Agentic AI / MCP'],
      featured: false,
      published: true,
      order: 4,
      createdAt: 'Apr 2026 — Present',
      updatedAt: '2026-12-18',
      blocks: [
        {
          id: 'aw-b1',
          type: 'specs',
          items: [
            { id: 'aw-s1', label: 'Role', value: 'Professional Cloud Architect Trainee · Google Cloud' },
            { id: 'aw-s2', label: 'Stack', value: 'Gemini Enterprise · Workspace Studio · Gemini 2.5 Flash · Cloud SQL · RAG · SHA-256' },
            { id: 'aw-s3', label: 'Impact', value: 'Turnaround cut from 48h to 30s' },
          ],
        },
        {
          id: 'aw-b2',
          type: 'text',
          content:
            'Prototyped reusable **Gemini Enterprise & Workspace Studio agents**, translating legacy HR flows into an **autonomous verification pipeline** (**Gemini 2.5 Flash, Cloud SQL, RAG, SHA-256 PDF sealing**) cutting turnaround from **48h to 30s**.',
        },
      ],
    },
    {
      id: 'post-hrms-rag-cost-opt',
      world: 'portfolio',
      tabSlug: 'blog',
      category: 'Project',
      title: 'HRMS RAG Chatbot & Cloud Cost Optimization',
      subtitle:
        'Full-stack Azure AI HRMS chatbot with ~70% search cost reduction via index restructuring and 94% lower LLM cost via GPT-4o-mini routing.',
      coverImage: '',
      tags: ['Azure OpenAI', 'Azure AI Search', 'Blob Storage', 'Semantic Kernel', 'RAG'],
      featured: false,
      published: true,
      order: 5,
      createdAt: 'Sep 2024 — Apr 2025',
      updatedAt: '2026-12-18',
      blocks: [
        {
          id: 'rag-b1',
          type: 'specs',
          items: [
            { id: 'rag-s1', label: 'Role', value: 'Application Development Engineer (Intern) · Starvision IT' },
            { id: 'rag-s2', label: 'Stack', value: 'Azure OpenAI · Azure AI Search · Blob Storage · Semantic Kernel SDK' },
            { id: 'rag-s3', label: 'Search Savings', value: '~70% (Standard → Basic tier)' },
            { id: 'rag-s4', label: 'LLM Savings', value: '94% vs. GPT-4o (GPT-4o-mini default)' },
          ],
        },
        {
          id: 'rag-b2',
          type: 'text',
          content:
            'Developed a full-stack AI-powered HRMS chatbot (**Azure OpenAI, Azure AI Search, Blob Storage, Semantic Kernel SDK**); restructured multi-source indexes to downgrade from Standard to Basic tier (**~70% search cost reduction**) and introduced multi-model routing defaulting to **GPT-4o-mini** (**94% lower LLM cost vs. GPT-4o**).',
        },
        {
          id: 'rag-b3',
          type: 'text',
          content:
            'Streamlined repetitive HR policy, leave, and new-hire onboarding inquiries within a modernized UI, modularizing the chat application into a reusable component across HRMS product lines.',
        },
      ],
    },
    {
      id: 'post-virus-resilient-filesharing',
      world: 'portfolio',
      tabSlug: 'blog',
      category: 'Project',
      title: 'Virus-Resilient File Sharing at Scale',
      subtitle:
        'Containerized Kubernetes microservice platform with real-time VirusTotal malware scanning, load-tested across 200–1,000 concurrent requests.',
      coverImage: '',
      tags: ['Kubernetes', 'React', 'Django', 'Redis', 'AWS DynamoDB', 'VirusTotal API'],
      featured: false,
      published: true,
      order: 6,
      createdAt: '',
      updatedAt: '2026-12-18',
      blocks: [
        {
          id: 'vr-b1',
          type: 'specs',
          items: [
            { id: 'vr-s1', label: 'Domain', value: 'Cloud & Distributed Computing' },
            { id: 'vr-s2', label: 'Platform', value: 'Kubernetes (Containerized Microservices)' },
            { id: 'vr-s3', label: 'Stack', value: 'React · Django · Redis · AWS DynamoDB · VirusTotal API' },
            { id: 'vr-s4', label: 'Load Test', value: '200–1,000 Concurrent Requests' },
          ],
        },
        {
          id: 'vr-b2',
          type: 'text',
          content:
            'Architected a containerized **Kubernetes microservice platform** (**React, Django, Redis, AWS DynamoDB, VirusTotal API**) for real-time malware-scanned file sharing; load-tested **200–1,000 concurrent requests** verifying stable horizontal autoscaling.',
        },
      ],
    },
    {
      id: 'post-uwb-ml-classification',
      world: 'portfolio',
      tabSlug: 'blog',
      category: 'Project',
      title: 'Machine Learning for UWB Signal Classification',
      subtitle:
        'Signal feature extraction and Random Forest classification on Ultra-Wideband (UWB) transceiver datasets to distinguish NLOS vs. LOS propagation for wireless localization.',
      coverImage: '',
      tags: ['Random Forest', 'Machine Learning'],
      featured: false,
      published: true,
      order: 7,
      createdAt: '',
      updatedAt: '2026-12-18',
      blocks: [
        {
          id: 'uwb-b1',
          type: 'specs',
          items: [
            { id: 'uwb-s1', label: 'Domain', value: 'Data Analytics' },
            { id: 'uwb-s2', label: 'Dataset', value: 'Ultra-Wideband (UWB) Transceiver Signals' },
            { id: 'uwb-s3', label: 'Model', value: 'Random Forest Classifier' },
            { id: 'uwb-s4', label: 'Objective', value: 'NLOS vs. LOS Propagation (Wireless Localization)' },
          ],
        },
        {
          id: 'uwb-b2',
          type: 'text',
          content:
            'Extracted signal features and trained **Random Forest classifiers** on **Ultra-Wideband (UWB)** transceiver datasets to distinguish **Non-Line-of-Sight (NLOS)** vs. **Line-of-Sight (LOS)** propagation for wireless localization.',
        },
      ],
    },
  ],
};

export type BlockPresetKey = 'blank' | 'recipe' | 'game' | 'project';

export function buildPresetBlocks(preset: BlockPresetKey): ContentBlock[] {
  if (preset === 'recipe') {
    return [
      {
        id: createId('blk'),
        type: 'specs',
        items: [
          { id: createId('sp'), label: 'Prep Time', value: '' },
          { id: createId('sp'), label: 'Cook Time', value: '' },
          { id: createId('sp'), label: 'Servings', value: '' },
          { id: createId('sp'), label: 'Difficulty', value: '' },
        ],
      },
      {
        id: createId('blk'),
        type: 'checklist',
        title: 'Ingredients',
        items: [{ id: createId('chk'), text: '', checked: false }],
      },
      { id: createId('blk'), type: 'heading', level: 2, text: 'Instructions' },
      { id: createId('blk'), type: 'text', content: '' },
    ];
  }

  if (preset === 'game') {
    return [
      {
        id: createId('blk'),
        type: 'rating',
        score: 8.0,
        maxScore: 10,
        label: 'Overall Score',
        status: 'Playing',
      },
      {
        id: createId('blk'),
        type: 'specs',
        items: [
          { id: createId('sp'), label: 'Platform', value: '' },
          { id: createId('sp'), label: 'Playtime', value: '' },
          { id: createId('sp'), label: 'Genre', value: '' },
        ],
      },
      { id: createId('blk'), type: 'heading', level: 2, text: 'Notes' },
      { id: createId('blk'), type: 'text', content: '' },
    ];
  }

  if (preset === 'project') {
    return [
      {
        id: createId('blk'),
        type: 'specs',
        items: [
          { id: createId('sp'), label: 'Role', value: '' },
          { id: createId('sp'), label: 'Stack', value: '' },
          { id: createId('sp'), label: 'Status', value: '' },
        ],
      },
      { id: createId('blk'), type: 'heading', level: 2, text: 'Overview' },
      { id: createId('blk'), type: 'text', content: '' },
    ];
  }

  return [{ id: createId('blk'), type: 'text', content: '' }];
}
