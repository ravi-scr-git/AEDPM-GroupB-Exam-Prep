/* AEDPM Group-B Exam Preparation App - Core Engine */

(function () {
  'use strict';

  // Application State
  const state = {
    topics: window.AEDPM_TOPICS || [],
    questions: window.AEDPM_QUESTIONS || [],
    mindmaps: window.AEDPM_MINDMAPS || [],
    topicExtras: window.AEDPM_TOPIC_EXTRAS || {},
    currentSection: 'all', // 'all', 'Establishment Rules', 'Financial Rules', 'Technical Subject'
    currentTopicId: 'est_1',
    currentView: 'notes', // Topic-scoped: 'notes', 'mindmaps', 'practice', 'matrix', 'flashcards' | Global: 'all-mcqs', 'exam'
    searchQuery: '',
    bookmarks: JSON.parse(localStorage.getItem('aedpm_bookmarks') || '[]'),
    completedTopics: JSON.parse(localStorage.getItem('aedpm_completed') || '[]'),
    
    // Practice & Overall Quiz Answer State
    practiceAnswerState: {}, // qId -> selectedOptionIdx
    overall: {
      section: 'all',
      topicId: 'all',
      search: '',
      page: 1,
      pageSize: 50
    },

    // Full Exam Simulator State
    exam: {
      active: false,
      questions: [],
      currentIndex: 0,
      userAnswers: {}, // qIndex -> optionIdx
      flagged: {}, // qIndex -> bool
      paletteOpen: false,
      timeRemaining: 7200, // 120 minutes in seconds
      timerInterval: null,
      submitted: false,
      score: { correct: 0, wrong: 0, unattempted: 0, totalMarks: 0 }
    },

    // Flashcard State
    flashcardIndex: 0,
    flashcardFlipped: false
  };

  const TOPIC_SCOPED_VIEWS = new Set(['notes', 'mindmaps', 'practice', 'matrix', 'flashcards']);

  // DOM Elements
  const el = {
    appLayout: document.getElementById('app-layout'),
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    sidebarToggle: document.getElementById('sidebar-toggle'),
    sidebarClose: document.getElementById('sidebar-close'),
    sidebarContent: document.getElementById('sidebar-content'),
    mainContent: document.getElementById('main-content-body'),
    searchInput: document.getElementById('sidebar-search'),
    sectionTabs: document.querySelectorAll('.nav-tab-btn'),
    viewButtons: document.querySelectorAll('.view-btn'),
    themeToggle: document.getElementById('theme-toggle'),
    statsBadge: document.getElementById('stats-badge')
  };

  const DRAWER_BREAKPOINT = 960;

  function isDrawerViewport() {
    return window.innerWidth <= DRAWER_BREAKPOINT;
  }

  function openDrawer() {
    if (!el.sidebar) return;
    el.sidebar.classList.add('open');
    el.sidebarBackdrop?.classList.add('visible');
    el.sidebarToggle?.setAttribute('aria-expanded', 'true');
  }

  function closeDrawer() {
    if (!el.sidebar) return;
    el.sidebar.classList.remove('open');
    el.sidebarBackdrop?.classList.remove('visible');
    el.sidebarToggle?.setAttribute('aria-expanded', 'false');
  }

  function syncToggleAria() {
    if (!el.sidebarToggle) return;
    if (isDrawerViewport()) {
      el.sidebarToggle.setAttribute('aria-expanded', el.sidebar?.classList.contains('open') ? 'true' : 'false');
    } else {
      el.sidebarToggle.setAttribute('aria-expanded', el.appLayout?.classList.contains('sidebar-collapsed') ? 'false' : 'true');
    }
  }

  // Helper: Save State
  function saveStorage() {
    localStorage.setItem('aedpm_bookmarks', JSON.stringify(state.bookmarks));
    localStorage.setItem('aedpm_completed', JSON.stringify(state.completedTopics));
  }

  // --- INIT APPLICATION ---
  function init() {
    setupEventListeners();
    renderSidebar();
    renderMainView();
    updateStatsBadge();
  }

  function updateStatsBadge() {
    if (el.statsBadge) {
      el.statsBadge.innerText = `${state.questions.length} MCQs | ${state.topics.length} Topics`;
    }
  }

  // --- EVENT LISTENERS ---
  function setupEventListeners() {
    // Sidebar Toggle (Drawer on Mobile/Tablet, Collapse on Desktop)
    el.sidebarToggle?.addEventListener('click', () => {
      if (isDrawerViewport()) {
        if (el.sidebar?.classList.contains('open')) {
          closeDrawer();
        } else {
          openDrawer();
        }
      } else {
        el.appLayout?.classList.toggle('sidebar-collapsed');
        syncToggleAria();
      }
    });

    el.sidebarClose?.addEventListener('click', closeDrawer);
    el.sidebarBackdrop?.addEventListener('click', closeDrawer);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isDrawerViewport() && el.sidebar?.classList.contains('open')) {
        closeDrawer();
      }
    });

    window.addEventListener('resize', () => {
      if (!isDrawerViewport()) {
        closeDrawer();
      }
      syncToggleAria();
    });

    syncToggleAria();

    // Section Tabs
    el.sectionTabs.forEach(btn => {
      btn.addEventListener('click', () => {
        el.sectionTabs.forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        state.currentSection = btn.dataset.section;
        renderSidebar();
      });
    });

    // View Switchers
    el.viewButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        el.viewButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.currentView = btn.dataset.view;
        btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        renderMainView();
      });
    });

    // Search Input
    if (el.searchInput) {
      el.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.toLowerCase();
        renderSidebar();
      });
    }

    // Theme Toggle
    if (el.themeToggle) {
      el.themeToggle.addEventListener('click', () => {
        const currentTheme = document.body.dataset.theme === 'light' ? 'dark' : 'light';
        document.body.dataset.theme = currentTheme;
        localStorage.setItem('aedpm_theme', currentTheme);
      });
      // Restore Theme
      const savedTheme = localStorage.getItem('aedpm_theme') || 'dark';
      document.body.dataset.theme = savedTheme;
    }
  }

  // --- RENDER SIDEBAR ---
  function renderSidebar() {
    if (!el.sidebarContent) return;

    let filtered = state.topics;
    if (state.currentSection !== 'all') {
      filtered = filtered.filter(t => t.section === state.currentSection);
    }
    if (state.searchQuery) {
      filtered = filtered.filter(t =>
        t.title.toLowerCase().includes(state.searchQuery) ||
        t.key_concepts.some(c => c.toLowerCase().includes(state.searchQuery))
      );
    }

    // Group by Section
    const groups = {};
    filtered.forEach(topic => {
      const grp = topic.module ? `${topic.section} - ${topic.module}` : topic.section;
      if (!groups[grp]) groups[grp] = [];
      groups[grp].push(topic);
    });

    let html = '';
    for (const [groupName, topicList] of Object.entries(groups)) {
      html += `<div class="section-group-title">${groupName}</div>`;
      topicList.forEach(t => {
        const isActive = t.id === state.currentTopicId ? 'active' : '';
        const isDone = state.completedTopics.includes(t.id) ? '✓ ' : '';
        html += `
          <div class="topic-nav-item ${isActive}" data-id="${t.id}">
            <span>${isDone}${t.title}</span>
          </div>
        `;
      });
    }

    if (filtered.length === 0) {
      html = `<div style="padding:1rem;color:var(--text-muted);font-size:0.85rem;">No matching topics found.</div>`;
    }

    el.sidebarContent.innerHTML = html;

    // Attach click events
    el.sidebarContent.querySelectorAll('.topic-nav-item').forEach(item => {
      item.addEventListener('click', () => {
        state.currentTopicId = item.dataset.id;
        state.flashcardIndex = 0;
        state.flashcardFlipped = false;
        if (!TOPIC_SCOPED_VIEWS.has(state.currentView)) {
          state.currentView = 'notes';
          el.viewButtons.forEach(b => {
            b.classList.toggle('active', b.dataset.view === 'notes');
          });
        }
        renderSidebar();
        renderMainView();
        if (isDrawerViewport()) {
          closeDrawer();
        }
      });
    });
  }

  function getCurrentTopic() {
    return state.topics.find(t => t.id === state.currentTopicId) || state.topics[0];
  }

  function switchView(viewName) {
    state.currentView = viewName;
    el.viewButtons.forEach(b => {
      const isMatch = b.dataset.view === viewName;
      b.classList.toggle('active', isMatch);
      if (isMatch) {
        b.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    });
    renderMainView();
  }

  function renderTopicContextBanner(topic, modeLabel, extraBadgeHtml) {
    const idx = state.topics.findIndex(t => t.id === topic.id);
    const hasPrev = idx > 0;
    const hasNext = idx >= 0 && idx < state.topics.length - 1;
    return `
      <div class="topic-context-banner">
        <div class="topic-context-meta">
          <div class="topic-context-kicker">
            <span class="tag-section">${formatInlineRichText(topic.section)}</span>
            ${topic.module ? `<span class="tag-section">${formatInlineRichText(topic.module)}</span>` : ''}
            <span class="tag-section" style="color:var(--accent);font-weight:700;">${escapeHtml(modeLabel)}</span>
            ${extraBadgeHtml || ''}
          </div>
          <div class="topic-context-title">${formatInlineRichText(topic.title)}</div>
        </div>
        <div class="topic-context-actions">
          <button class="btn-secondary btn-sm" id="ctx-prev-topic" ${!hasPrev ? 'disabled' : ''} title="Previous Syllabus Topic">← Prev</button>
          <button class="btn-secondary btn-sm" id="ctx-next-topic" ${!hasNext ? 'disabled' : ''} title="Next Syllabus Topic">Next →</button>
        </div>
      </div>
    `;
  }

  function attachTopicContextHandlers(topic) {
    const idx = state.topics.findIndex(t => t.id === topic.id);
    if (idx > 0) {
      document.getElementById('ctx-prev-topic')?.addEventListener('click', () => {
        state.currentTopicId = state.topics[idx - 1].id;
        state.flashcardIndex = 0;
        state.flashcardFlipped = false;
        renderSidebar();
        renderMainView();
      });
    }
    if (idx >= 0 && idx < state.topics.length - 1) {
      document.getElementById('ctx-next-topic')?.addEventListener('click', () => {
        state.currentTopicId = state.topics[idx + 1].id;
        state.flashcardIndex = 0;
        state.flashcardFlipped = false;
        renderSidebar();
        renderMainView();
      });
    }
  }

  // --- RENDER MAIN VIEW ROUTER ---
  function renderMainView(preserveScroll) {
    if (!el.mainContent) return;
    if (!preserveScroll) {
      el.mainContent.scrollTop = 0;
    }

    switch (state.currentView) {
      case 'notes':
        renderTopicNotes();
        break;
      case 'mindmaps':
        renderMindMapsView();
        break;
      case 'practice':
        renderPracticeQuiz();
        break;
      case 'matrix':
        renderDeprecatedMatrix();
        break;
      case 'flashcards':
        renderFlashcards();
        break;
      case 'all-mcqs':
        renderOverallMcqs();
        break;
      case 'exam':
        renderExamSimulator();
        break;
      default:
        renderTopicNotes();
    }
  }

  // --- VIEW 1: TOPIC NOTES ---
  function renderTopicNotes() {
    const topic = state.topics.find(t => t.id === state.currentTopicId) || state.topics[0];
    if (!topic) return;

    const isBookmarked = state.completedTopics.includes(topic.id);
    const relatedQuestions = state.questions.filter(q => q.topic_id === topic.id);

    const currentIdx = state.topics.findIndex(t => t.id === topic.id);
    const prevTopic = currentIdx > 0 ? state.topics[currentIdx - 1] : null;
    const nextTopic = currentIdx >= 0 && currentIdx < state.topics.length - 1 ? state.topics[currentIdx + 1] : null;

    let html = `
      <div class="topic-header-card">
        <div class="topic-meta">
          <span class="tag-section">${formatInlineRichText(topic.section)}</span>
          ${topic.module ? `<span class="tag-section">${formatInlineRichText(topic.module)}</span>` : ''}
        </div>
        <h1 class="topic-title">${formatInlineRichText(topic.title)}</h1>
        ${topic.subtitle ? `<div class="topic-subtitle">${formatInlineRichText(topic.subtitle)}</div>` : ''}
        
        <div class="topic-header-actions">
          <button class="btn-primary" id="btn-practice-this-topic">
            Practice ${relatedQuestions.length} Topic MCQs
          </button>
          <button class="btn-secondary" id="btn-toggle-completed">
            ${isBookmarked ? 'Mark Incomplete' : 'Mark Completed'}
          </button>
        </div>
      </div>

      <!-- Statutory Paras and Rules -->
      ${topic.statutory_paras_and_rules && topic.statutory_paras_and_rules.length > 0 ? `
        <div class="statutory-box">
          <div style="font-weight: 700; color: var(--accent); font-size: 0.95rem; margin-bottom: 0.6rem; display: flex; align-items: center; gap: 0.5rem;">
            <span>📜</span> ORIGINAL MANUAL PARAS &amp; STATUTORY CODES
          </div>
          <ul style="margin: 0; padding-left: 1.25rem; font-size: 0.88rem; color: var(--text-primary); line-height: 1.6;">
            ${topic.statutory_paras_and_rules.map(p => `<li><strong>${formatInlineRichText(p)}</strong></li>`).join('')}
          </ul>
        </div>
      ` : ''}

      <!-- Historical Roots, Pioneers & Evolution -->
      ${topic.roots_and_evolution ? `
        <div class="info-section-card">
          <div style="font-weight: 700; color: var(--warning); font-size: 0.95rem; margin-bottom: 0.75rem; display: flex; align-items: center; gap: 0.5rem;">
            <span>🏛️</span> HISTORICAL ROOTS, PIONEERS &amp; EVOLUTION
          </div>
          <div class="responsive-grid-240" style="font-size: 0.88rem; margin-bottom: 0.75rem;">
            <div style="background: var(--bg-tertiary); padding: 0.75rem; border-radius: 6px;">
              <span style="color: var(--text-muted); display: block; font-size: 0.75rem; text-transform: uppercase;">Origin / Founding Year</span>
              <strong style="color: var(--text-primary);">${formatInlineRichText(topic.roots_and_evolution.origin_year || 'N/A')}</strong>
            </div>
            <div style="background: var(--bg-tertiary); padding: 0.75rem; border-radius: 6px;">
              <span style="color: var(--text-muted); display: block; font-size: 0.75rem; text-transform: uppercase;">Key Pioneers &amp; Architects</span>
              <strong style="color: var(--text-primary);">${formatInlineRichText(topic.roots_and_evolution.key_persons || 'N/A')}</strong>
            </div>
            ${topic.roots_and_evolution.statistics ? `
              <div style="background: var(--bg-tertiary); padding: 0.75rem; border-radius: 6px; grid-column: 1 / -1;">
                <span style="color: var(--text-muted); display: block; font-size: 0.75rem; text-transform: uppercase;">Scale &amp; Benchmark Statistics</span>
                <span style="color: var(--text-primary);">${formatInlineRichText(topic.roots_and_evolution.statistics)}</span>
              </div>
            ` : ''}
          </div>
          ${topic.roots_and_evolution.milestones && topic.roots_and_evolution.milestones.length > 0 ? `
            <div style="margin-top: 0.5rem;">
              <span style="color: var(--text-muted); font-size: 0.8rem; font-weight: 600; text-transform: uppercase;">Chronological Milestones:</span>
              <ul style="margin: 0.4rem 0 0 1.25rem; font-size: 0.85rem; color: var(--text-secondary); line-height: 1.5;">
                ${topic.roots_and_evolution.milestones.map(m => `<li>${formatInlineRichText(m)}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
        </div>
      ` : ''}

      <!-- Language Tutorials & Reference Portals -->
      ${topic.language_tutorials_and_references && topic.language_tutorials_and_references.length > 0 ? `
        <div class="info-section-card">
          <div style="font-weight: 700; color: var(--success); font-size: 0.95rem; margin-bottom: 0.75rem; display: flex; align-items: center; gap: 0.5rem;">
            <span>💻</span> AUTHORITATIVE LANGUAGE TUTORIALS &amp; OFFICIAL DOCUMENTATION
          </div>
          <div class="responsive-grid-280">
            ${topic.language_tutorials_and_references.map(lt => `
              <div style="background: var(--bg-tertiary); padding: 0.85rem; border-radius: 6px; border-left: 3px solid var(--success); overflow-wrap: anywhere;">
                <strong style="color: var(--text-primary); font-size: 0.95rem;">${lt.language || lt.technology}</strong>
                <div style="font-size: 0.78rem; color: var(--text-muted); margin: 0.2rem 0;">Standard: ${lt.standard}</div>
                <div style="margin-top: 0.4rem; font-size: 0.82rem;">
                  <a href="${lt.official_docs}" target="_blank" rel="noopener noreferrer" style="color: var(--accent); font-weight: 600;">📖 Official Docs ↗</a>
                </div>
                ${lt.recommended_tutorials && lt.recommended_tutorials.length > 0 ? `
                  <div style="margin-top: 0.4rem; font-size: 0.8rem; color: var(--text-secondary);">
                    <strong>Tutorials:</strong><br>
                    ${lt.recommended_tutorials.map(tut => `<div>• ${tut.replace(/https?:\/\/[^\s]+/g, url => `<a href="${url}" target="_blank" rel="noopener" style="color:var(--accent);">${url}</a>`)}</div>`).join('')}
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- Syllabus External Links Comprehensive Audit -->
      ${topic.syllabus_links_audit && topic.syllabus_links_audit.length > 0 ? `
        <div class="info-section-card">
          <div style="font-weight: 700; color: var(--purple); font-size: 0.95rem; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
            <span>🔍</span> SYLLABUS EXTERNAL LINKS EVALUATION &amp; MIGRATION AUDIT
          </div>
          <p style="font-size: 0.82rem; color: var(--text-secondary); margin-bottom: 0.75rem;">
            Evaluation of links from pages 7–10 of the official Railway Board syllabus document. Deprecated, acquired, and defunct references have been audited and updated to current authoritative standards.
          </p>
          <div class="table-scroll-wrap">
            <table style="width: 100%; min-width: 600px; border-collapse: collapse; font-size: 0.84rem;">
              <thead>
                <tr style="background: var(--bg-tertiary); color: var(--text-primary); text-align: left;">
                  <th style="padding: 0.6rem; border: 1px solid var(--border);">Syllabus Topic</th>
                  <th style="padding: 0.6rem; border: 1px solid var(--border);">Link in Syllabus</th>
                  <th style="padding: 0.6rem; border: 1px solid var(--border);">Status</th>
                  <th style="padding: 0.6rem; border: 1px solid var(--border);">Audit Analysis &amp; Extraction</th>
                  <th style="padding: 0.6rem; border: 1px solid var(--border);">Current Authoritative Resource</th>
                </tr>
              </thead>
              <tbody>
                ${topic.syllabus_links_audit.map(item => `
                  <tr>
                    <td style="padding: 0.6rem; border: 1px solid var(--border); font-weight: 600;">${formatInlineRichText(item.syllabus_topic)}</td>
                    <td style="padding: 0.6rem; border: 1px solid var(--border); font-family: var(--mono); font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(item.syllabus_url)}</td>
                    <td style="padding: 0.6rem; border: 1px solid var(--border);">
                      <span style="display: inline-block; padding: 0.15rem 0.45rem; border-radius: 4px; font-size: 0.72rem; font-weight: 700; background: ${
                        item.status.includes('DEFUNCT') || item.status.includes('SHUT DOWN') ? 'rgba(239, 68, 68, 0.15); color: var(--danger);' :
                        item.status.includes('Acquired') || item.status.includes('Retired') ? 'rgba(245, 158, 11, 0.15); color: var(--warning);' :
                        'rgba(16, 185, 129, 0.15); color: var(--success);'
                      }">${escapeHtml(item.status)}</span>
                    </td>
                    <td style="padding: 0.6rem; border: 1px solid var(--border); color: var(--text-secondary);">${formatInlineRichText(item.audit_analysis)}</td>
                    <td style="padding: 0.6rem; border: 1px solid var(--border);">
                      <a href="${item.modern_replacement_url}" target="_blank" rel="noopener noreferrer" style="color: var(--accent); text-decoration: underline; font-weight: 600;">Open Active Portal ↗</a>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}

      <!-- Deprecated vs Modern Callout -->
      ${topic.deprecated_vs_modern ? `
        <div class="deprecated-box">
          <div class="deprecated-title">
            <span>⚠️ DEPRECATED / LEGACY vs MODERN STANDARD EVALUATION</span>
          </div>
          <div style="font-size:0.9rem;">
            <strong>Legacy / Deprecated:</strong> ${formatInlineRichText(topic.deprecated_vs_modern.deprecated_practice)}<br>
            <strong>Modern Enterprise Standard:</strong> ${formatInlineRichText(topic.deprecated_vs_modern.modern_practice)}<br>
            <span style="color:var(--text-secondary);font-size:0.85rem;margin-top:0.3rem;display:block;">${formatInlineRichText(topic.deprecated_vs_modern.transition_notes || '')}</span>
          </div>
        </div>
      ` : ''}

      <!-- Official References -->
      ${topic.official_references && topic.official_references.length > 0 ? `
        <div class="reference-box">
          <div style="font-weight:700;color:var(--accent);margin-bottom:0.4rem;">
            OFFICIAL RAILWAY &amp; STATUTORY REFERENCES
          </div>
          <ul style="padding-left:1.25rem;font-size:0.88rem;color:var(--text-secondary);">
            ${topic.official_references.map(r => `<li>${formatInlineRichText(r)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}

      <!-- Key Concepts Grid -->
      <div style="margin: 1.5rem 0;">
        <h3 style="font-size: 1.1rem; color: var(--accent); margin-bottom: 0.75rem;">Core Concepts &amp; Statutory Rules</h3>
        <div class="concepts-grid">
          ${topic.key_concepts.map(c => `<div class="concept-chip">${formatInlineRichText(c)}</div>`).join('')}
        </div>
      </div>

      <!-- Detailed Notes Markdown / Content -->
      <div class="notes-prose">
        ${formatMarkdown(topic.detailed_notes)}
      </div>

      <div class="topic-footer-nav">
        <button class="btn-secondary" id="btn-prev-topic" ${!prevTopic ? 'disabled' : ''}>
          ← ${prevTopic ? escapeHtml(prevTopic.title) : 'Start of Syllabus'}
        </button>
        <button class="btn-secondary" id="btn-next-topic" ${!nextTopic ? 'disabled' : ''}>
          ${nextTopic ? escapeHtml(nextTopic.title) : 'End of Syllabus'} →
        </button>
      </div>
    `;

    el.mainContent.innerHTML = html;

    // Attach topic buttons
    document.getElementById('btn-practice-this-topic')?.addEventListener('click', () => {
      switchView('practice');
    });

    document.getElementById('btn-toggle-completed')?.addEventListener('click', () => {
      if (state.completedTopics.includes(topic.id)) {
        state.completedTopics = state.completedTopics.filter(id => id !== topic.id);
      } else {
        state.completedTopics.push(topic.id);
      }
      saveStorage();
      renderSidebar();
      renderTopicNotes();
    });

    if (prevTopic) {
      document.getElementById('btn-prev-topic')?.addEventListener('click', () => {
        state.currentTopicId = prevTopic.id;
        renderSidebar();
        renderMainView();
      });
    }

    if (nextTopic) {
      document.getElementById('btn-next-topic')?.addEventListener('click', () => {
        state.currentTopicId = nextTopic.id;
        renderSidebar();
        renderMainView();
      });
    }
  }

  // --- VIEW 2: MIND MAPS & DESIGN FLOWS (Topic-Scoped) ---
  function renderMindMapsView() {
    const topic = getCurrentTopic();
    if (!topic) return;
    const topicMaps = state.mindmaps.filter(m => m.topic_id === topic.id);

    let html = renderTopicContextBanner(
      topic,
      `Mind Maps & Flows (${topicMaps.length})`,
      ''
    );

    if (topicMaps.length === 0) {
      html += `
        <div class="info-section-card" style="text-align:center;color:var(--text-secondary);">
          No mind maps configured for this topic yet.
        </div>
      `;
    }

    topicMaps.forEach(map => {
      html += `
        <div class="flow-card">
          <div class="flow-card-header">
            <span class="tag-section">${escapeHtml(map.category)}</span>
            <h2 style="font-size: 1.22rem; margin: 0.45rem 0; color: var(--accent);">${formatInlineRichText(map.title)}</h2>
            <p style="color: var(--text-secondary); font-size: 0.9rem;">${formatInlineRichText(map.description)}</p>
          </div>
          <div class="flow-svg-hint">↔ Swipe horizontally to view full diagram</div>
          <div class="flow-svg-scroll">
            ${map.svg}
          </div>
          ${map.details && map.details.length > 0 ? `
            <div style="background: var(--bg-tertiary); padding: 1rem; border-radius: 8px; font-size: 0.88rem;">
              <strong style="color: var(--accent); display: block; margin-bottom: 0.4rem;">Architectural Breakdown &amp; Exam Notes:</strong>
              <ul style="padding-left: 1.25rem; color: var(--text-secondary);">
                ${map.details.map(d => `<li>${formatInlineRichText(d)}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
        </div>
      `;
    });

    el.mainContent.innerHTML = html;
    attachTopicContextHandlers(topic);
  }

  function renderQuestionCardHtml(q, displayNumber) {
    const userSelected = state.practiceAnswerState[q.id];
    const isAnswered = userSelected !== undefined;

    return `
      <div class="q-card" id="q-card-${q.id}">
        <div class="q-header">
          <span class="q-badge">${escapeHtml(q.id)} &bull; ${escapeHtml(q.page)}</span>
          <span style="font-size:0.75rem; color:var(--text-muted);">${escapeHtml(q.section)}</span>
        </div>
        <div class="q-text">${displayNumber}. ${formatInlineRichText(q.question)}</div>
        <div class="options-grid">
          ${q.options.map((opt, optIdx) => {
            let optClass = '';
            if (isAnswered) {
              if (optIdx === q.answer) optClass = 'show-correct';
              if (userSelected === optIdx) {
                optClass = optIdx === q.answer ? 'selected-correct' : 'selected-wrong';
              }
            }
            return `
              <button class="option-btn ${optClass}" data-qid="${q.id}" data-opt="${optIdx}" ${isAnswered ? 'disabled' : ''}>
                <strong>${String.fromCharCode(65 + optIdx)}.</strong> <span class="option-text">${formatInlineRichText(opt)}</span>
              </button>
            `;
          }).join('')}
        </div>
        ${isAnswered ? `
          <div class="q-explanation">
            <strong>${userSelected === q.answer ? '✓ Correct Answer!' : '✗ Incorrect!'}</strong><br>
            ${formatInlineRichText(q.explanation)}
          </div>
        ` : ''}
      </div>
    `;
  }

  // --- VIEW 3: PRACTICE MCQS (Topic-Scoped) ---
  function renderPracticeQuiz() {
    const topic = getCurrentTopic();
    if (!topic) return;

    const topicQuestions = state.questions.filter(q => q.topic_id === topic.id);
    let answeredCount = 0;
    let correctCount = 0;
    topicQuestions.forEach(q => {
      const sel = state.practiceAnswerState[q.id];
      if (sel !== undefined) {
        answeredCount++;
        if (sel === q.answer) correctCount++;
      }
    });

    const statsPill = `<span class="tag-section" style="color:var(--success);font-weight:700;">Score: ${correctCount} / ${answeredCount} answered</span>`;

    let html = renderTopicContextBanner(topic, `Practice MCQs (${topicQuestions.length})`, statsPill);

    html += `
      <div class="practice-toolbar" style="margin-bottom: 1rem;">
        <p class="page-intro-subtitle">
          Practicing all <strong>${topicQuestions.length}</strong> unique exam MCQs dedicated to this syllabus topic.
        </p>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          ${answeredCount > 0 ? `<button class="btn-secondary btn-sm" id="btn-reset-topic-mcqs">Reset Topic Answers</button>` : ''}
          <button class="btn-secondary btn-sm" id="btn-goto-overall-mcqs">Browse Overall Bank (${state.questions.length}) ↗</button>
        </div>
      </div>

      <div class="quiz-container">
        ${topicQuestions.map((q, idx) => renderQuestionCardHtml(q, idx + 1)).join('')}
      </div>
    `;

    el.mainContent.innerHTML = html;
    attachTopicContextHandlers(topic);

    document.getElementById('btn-reset-topic-mcqs')?.addEventListener('click', () => {
      topicQuestions.forEach(q => { delete state.practiceAnswerState[q.id]; });
      renderPracticeQuiz();
    });

    document.getElementById('btn-goto-overall-mcqs')?.addEventListener('click', () => {
      switchView('all-mcqs');
    });

    el.mainContent.querySelectorAll('.option-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const qId = btn.dataset.qid;
        const optIdx = parseInt(btn.dataset.opt, 10);
        const scrollTop = el.mainContent.scrollTop;
        state.practiceAnswerState[qId] = optIdx;
        renderPracticeQuiz();
        el.mainContent.scrollTop = scrollTop;
      });
    });
  }

  // --- GLOBAL VIEW: OVERALL MCQS BANK ---
  function renderOverallMcqs() {
    let filtered = state.questions;
    if (state.overall.section !== 'all') {
      filtered = filtered.filter(q => q.section === state.overall.section);
    }
    if (state.overall.topicId !== 'all') {
      filtered = filtered.filter(q => q.topic_id === state.overall.topicId);
    }
    if (state.overall.search.trim()) {
      const qTerm = state.overall.search.trim().toLowerCase();
      filtered = filtered.filter(q =>
        q.id.toLowerCase().includes(qTerm) ||
        q.question.toLowerCase().includes(qTerm) ||
        q.explanation.toLowerCase().includes(qTerm) ||
        q.options.some(o => o.toLowerCase().includes(qTerm))
      );
    }

    const totalFiltered = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / state.overall.pageSize));
    if (state.overall.page > totalPages) state.overall.page = totalPages;
    if (state.overall.page < 1) state.overall.page = 1;

    const startIdx = (state.overall.page - 1) * state.overall.pageSize;
    const pageQuestions = filtered.slice(startIdx, startIdx + state.overall.pageSize);

    let totalAnswered = 0;
    let totalCorrect = 0;
    state.questions.forEach(q => {
      const sel = state.practiceAnswerState[q.id];
      if (sel !== undefined) {
        totalAnswered++;
        if (sel === q.answer) totalCorrect++;
      }
    });

    const topicsInSection = state.overall.section === 'all'
      ? state.topics
      : state.topics.filter(t => t.section === state.overall.section);

    let html = `
      <div class="practice-toolbar">
        <div>
          <h1 class="page-intro-title">Overall MCQ Question Bank (Global)</h1>
          <p class="page-intro-subtitle">
            Full syllabus bank across all 47 topics (${state.questions.length} MCQs) &bull; Progress: <strong>${totalCorrect} / ${totalAnswered}</strong> correct
          </p>
        </div>
        ${totalAnswered > 0 ? `<button class="btn-secondary btn-sm" id="btn-reset-all-mcqs">Reset All Answers</button>` : ''}
      </div>

      <div class="overall-filters-bar">
        <div class="overall-filter-group">
          <label class="overall-filter-label" for="overall-section-select">Section</label>
          <select id="overall-section-select" class="practice-topic-select">
            <option value="all" ${state.overall.section === 'all' ? 'selected' : ''}>All Sections (${state.questions.length})</option>
            <option value="Establishment Rules" ${state.overall.section === 'Establishment Rules' ? 'selected' : ''}>Establishment Rules</option>
            <option value="Financial Rules" ${state.overall.section === 'Financial Rules' ? 'selected' : ''}>Financial Rules</option>
            <option value="Technical Subject" ${state.overall.section === 'Technical Subject' ? 'selected' : ''}>Technical Subject</option>
          </select>
        </div>
        <div class="overall-filter-group">
          <label class="overall-filter-label" for="overall-topic-select">Topic Filter</label>
          <select id="overall-topic-select" class="practice-topic-select">
            <option value="all">All Topics in Selection</option>
            ${topicsInSection.map(t => `
              <option value="${t.id}" ${t.id === state.overall.topicId ? 'selected' : ''}>${escapeHtml(t.title)}</option>
            `).join('')}
          </select>
        </div>
        <div class="overall-filter-group">
          <label class="overall-filter-label" for="overall-search-input">Search Questions</label>
          <input type="search" id="overall-search-input" class="search-input" placeholder="Search ID, keyword, rule..." value="${escapeHtml(state.overall.search)}">
        </div>
      </div>

      <div class="quiz-container">
        ${pageQuestions.length > 0
          ? pageQuestions.map((q, idx) => renderQuestionCardHtml(q, startIdx + idx + 1)).join('')
          : `<div class="info-section-card" style="text-align:center;color:var(--text-secondary);">No questions match your current filter.</div>`}
      </div>

      <div class="pagination-bar">
        <button class="btn-secondary btn-sm" id="btn-overall-prev" ${state.overall.page <= 1 ? 'disabled' : ''}>← Previous 50</button>
        <span class="pagination-info">
          Showing ${totalFiltered === 0 ? 0 : startIdx + 1}–${Math.min(startIdx + state.overall.pageSize, totalFiltered)} of ${totalFiltered} MCQs (Page ${state.overall.page} of ${totalPages})
        </span>
        <button class="btn-secondary btn-sm" id="btn-overall-next" ${state.overall.page >= totalPages ? 'disabled' : ''}>Next 50 →</button>
      </div>
    `;

    el.mainContent.innerHTML = html;

    document.getElementById('overall-section-select')?.addEventListener('change', (e) => {
      state.overall.section = e.target.value;
      state.overall.topicId = 'all';
      state.overall.page = 1;
      renderOverallMcqs();
    });

    document.getElementById('overall-topic-select')?.addEventListener('change', (e) => {
      state.overall.topicId = e.target.value;
      state.overall.page = 1;
      renderOverallMcqs();
    });

    document.getElementById('overall-search-input')?.addEventListener('input', (e) => {
      state.overall.search = e.target.value;
      state.overall.page = 1;
      renderOverallMcqs();
      const inp = document.getElementById('overall-search-input');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });

    document.getElementById('btn-reset-all-mcqs')?.addEventListener('click', () => {
      state.practiceAnswerState = {};
      renderOverallMcqs();
    });

    document.getElementById('btn-overall-prev')?.addEventListener('click', () => {
      if (state.overall.page > 1) {
        state.overall.page--;
        el.mainContent.scrollTop = 0;
        renderOverallMcqs();
      }
    });

    document.getElementById('btn-overall-next')?.addEventListener('click', () => {
      if (state.overall.page < totalPages) {
        state.overall.page++;
        el.mainContent.scrollTop = 0;
        renderOverallMcqs();
      }
    });

    el.mainContent.querySelectorAll('.option-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const qId = btn.dataset.qid;
        const optIdx = parseInt(btn.dataset.opt, 10);
        const scrollTop = el.mainContent.scrollTop;
        state.practiceAnswerState[qId] = optIdx;
        renderOverallMcqs();
        el.mainContent.scrollTop = scrollTop;
      });
    });
  }

  // --- VIEW 4: FULL EXAM SIMULATOR (100 Questions Timed CBT) ---
  function renderExamSimulator() {
    if (!state.exam.active && !state.exam.submitted) {
      renderExamWelcome();
      return;
    }

    if (state.exam.submitted) {
      renderExamResults();
      return;
    }

    // Active Exam Running
    renderActiveExamScreen();
  }

  function renderExamWelcome() {
    el.mainContent.innerHTML = `
      <div class="exam-welcome-card">
        <h1 style="color: var(--accent); font-size: clamp(1.35rem, 2.5vw, 1.8rem); margin-bottom: 0.85rem; text-align: center;">
          Railway Group 'B' Centralized CBT Simulator
        </h1>
        <p style="color: var(--text-secondary); margin-bottom: 1.5rem; text-align: center;">
          Simulates the official Railway Board CBT/TBT for Miscellaneous Cadre AEDPM (Common Vacancy Cycle 2027-2028).
        </p>

        <div style="background: var(--bg-primary); padding: 1.25rem; border-radius: 8px; border: 1px solid var(--border); margin-bottom: 1.75rem;">
          <h3 style="color: var(--text-primary); margin-bottom: 0.75rem; font-size: 1.02rem;">Official CBT Rules &amp; Scheme of Marking:</h3>
          <ul style="color: var(--text-secondary); font-size: 0.92rem; line-height: 1.75; padding-left: 1.35rem;">
            <li><strong>Total Questions:</strong> 100 Multiple Choice Questions (randomized across all syllabus sections).</li>
            <li><strong>Total Time:</strong> 120 Minutes (2 Hours).</li>
            <li><strong>Marking Scheme:</strong> +1.0 Mark for each correct answer.</li>
            <li><strong>Negative Marking:</strong> <strong>-1/3 (-0.33) Mark</strong> deducted for each wrong answer.</li>
            <li>Zero marks for unattempted questions.</li>
            <li>Qualifying Benchmark: 60% Marks (80% for Outstanding).</li>
          </ul>
        </div>

        <div style="text-align: center;">
          <button class="btn-primary" id="btn-start-exam" style="font-size: 1.02rem; padding: 0.85rem 2rem; width: min(100%, 340px);">
            Start 100-Question Mock Test
          </button>
        </div>
      </div>
    `;

    document.getElementById('btn-start-exam')?.addEventListener('click', startExam);
  }

  function startExam() {
    // Pick 100 randomized questions
    const shuffled = [...state.questions].sort(() => 0.5 - Math.random());
    state.exam.questions = shuffled.slice(0, 100);
    state.exam.active = true;
    state.exam.submitted = false;
    state.exam.currentIndex = 0;
    state.exam.userAnswers = {};
    state.exam.flagged = {};
    state.exam.paletteOpen = false;
    state.exam.timeRemaining = 7200; // 120 mins

    if (state.exam.timerInterval) clearInterval(state.exam.timerInterval);
    state.exam.timerInterval = setInterval(() => {
      state.exam.timeRemaining--;
      updateExamTimerDisplay();
      if (state.exam.timeRemaining <= 0) {
        clearInterval(state.exam.timerInterval);
        submitExam();
      }
    }, 1000);

    renderActiveExamScreen();
  }

  function updateExamTimerDisplay() {
    const timerEl = document.getElementById('exam-timer');
    if (!timerEl) return;
    const mins = Math.floor(state.exam.timeRemaining / 60);
    const secs = state.exam.timeRemaining % 60;
    timerEl.innerText = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  function renderActiveExamScreen() {
    const qIndex = state.exam.currentIndex;
    const currentQ = state.exam.questions[qIndex];
    const userSelected = state.exam.userAnswers[qIndex];
    const answeredCount = Object.keys(state.exam.userAnswers).length;

    const html = `
      <div class="exam-layout">
        <!-- Main Question Area -->
        <div class="exam-main">
          <div class="exam-q-header">
            <span style="font-weight: 700; color: var(--accent);">Question ${qIndex + 1} of 100</span>
            <span style="color: var(--text-muted); font-size: 0.84rem;">${currentQ.section} (${currentQ.page})</span>
          </div>

          <div style="font-size: clamp(1rem, 1.8vw, 1.15rem); font-weight: 600; color: var(--text-primary); margin-bottom: 1.35rem; line-height: 1.55;">
            ${formatInlineRichText(currentQ.question)}
          </div>

          <div class="options-grid" style="margin-bottom: 1.75rem;">
            ${currentQ.options.map((opt, optIdx) => `
              <button class="option-btn ${userSelected === optIdx ? 'selected-correct' : ''}" data-opt="${optIdx}">
                <strong>${String.fromCharCode(65 + optIdx)}.</strong> <span class="option-text">${formatInlineRichText(opt)}</span>
              </button>
            `).join('')}
          </div>

          <div class="exam-actions-bar">
            <div class="exam-actions-group">
              <button class="btn-secondary" id="btn-exam-prev" ${qIndex === 0 ? 'disabled' : ''}>Previous</button>
              <button class="btn-primary" id="btn-exam-next" ${qIndex === 99 ? 'disabled' : ''}>Next</button>
            </div>
            <div class="exam-actions-group">
              <button class="btn-secondary" id="btn-exam-flag">
                ${state.exam.flagged[qIndex] ? 'Unmark Review' : 'Mark for Review'}
              </button>
              <button class="btn-primary" id="btn-exam-submit" style="background: var(--danger); border-color: var(--danger);">
                Submit CBT Test
              </button>
            </div>
          </div>
        </div>

        <!-- Sidebar Palette -->
        <div class="exam-sidebar">
          <div class="exam-sidebar-top">
            <div class="timer-box" id="exam-timer">120:00</div>
            <button class="btn-secondary palette-toggle-btn" id="btn-toggle-palette" type="button" aria-expanded="${state.exam.paletteOpen ? 'true' : 'false'}">
              <span>${state.exam.paletteOpen ? 'Hide Palette ▲' : 'Palette ▼'}</span>
              <span style="font-size:0.78rem; color:var(--accent);">(${answeredCount}/100)</span>
            </button>
          </div>
          <div class="exam-palette-panel ${state.exam.paletteOpen ? 'open' : ''}">
            <div style="font-size: 0.85rem; font-weight: bold; margin-bottom: 0.5rem; color: var(--text-secondary);">
              Question Palette (${answeredCount}/100 Answered)
            </div>
            <div class="palette-grid">
              ${state.exam.questions.map((_, i) => {
                let pClass = '';
                if (i === qIndex) pClass += ' active';
                if (state.exam.userAnswers[i] !== undefined) pClass += ' answered';
                if (state.exam.flagged[i]) pClass += ' flagged';
                return `<button class="palette-btn ${pClass}" data-idx="${i}">${i + 1}</button>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    el.mainContent.innerHTML = html;
    updateExamTimerDisplay();

    // Event handlers for active exam
    document.getElementById('btn-toggle-palette')?.addEventListener('click', () => {
      state.exam.paletteOpen = !state.exam.paletteOpen;
      renderActiveExamScreen();
    });
    el.mainContent.querySelectorAll('.option-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.exam.userAnswers[qIndex] = parseInt(btn.dataset.opt, 10);
        renderActiveExamScreen();
      });
    });

    document.getElementById('btn-exam-prev')?.addEventListener('click', () => {
      if (state.exam.currentIndex > 0) {
        state.exam.currentIndex--;
        renderActiveExamScreen();
      }
    });

    document.getElementById('btn-exam-next')?.addEventListener('click', () => {
      if (state.exam.currentIndex < 99) {
        state.exam.currentIndex++;
        renderActiveExamScreen();
      }
    });

    document.getElementById('btn-exam-flag')?.addEventListener('click', () => {
      state.exam.flagged[qIndex] = !state.exam.flagged[qIndex];
      renderActiveExamScreen();
    });

    document.getElementById('btn-exam-submit')?.addEventListener('click', () => {
      if (confirm('Are you sure you want to finish and submit your CBT Exam?')) {
        submitExam();
      }
    });

    el.mainContent.querySelectorAll('.palette-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.exam.currentIndex = parseInt(btn.dataset.idx, 10);
        renderActiveExamScreen();
      });
    });
  }

  function submitExam() {
    clearInterval(state.exam.timerInterval);
    state.exam.active = false;
    state.exam.submitted = true;

    let correct = 0;
    let wrong = 0;
    let unattempted = 0;

    state.exam.questions.forEach((q, idx) => {
      const ans = state.exam.userAnswers[idx];
      if (ans === undefined) {
        unattempted++;
      } else if (ans === q.answer) {
        correct++;
      } else {
        wrong++;
      }
    });

    // Score calculation with -1/3 negative marking
    const netMarks = (correct * 1.0) - (wrong * (1.0 / 3.0));
    state.exam.score = {
      correct,
      wrong,
      unattempted,
      totalMarks: Math.max(0, netMarks).toFixed(2)
    };

    renderExamResults();
  }

  function renderExamResults() {
    const sc = state.exam.score;
    const percentage = ((parseFloat(sc.totalMarks) / 100.0) * 100).toFixed(1);
    const isPassed = parseFloat(sc.totalMarks) >= 60.0;

    let html = `
      <div class="exam-results-card">
        <h1 style="color: var(--accent); text-align: center; margin-bottom: 0.5rem; font-size: clamp(1.35rem, 2.5vw, 1.8rem);">CBT Exam Results</h1>
        <div style="text-align: center; font-size: clamp(1.1rem, 2.2vw, 1.5rem); font-weight: 800; color: ${isPassed ? 'var(--success)' : 'var(--danger)'}; margin-bottom: 1.5rem;">
          ${isPassed ? 'QUALIFIED (>= 60%)' : 'DID NOT QUALIFY (< 60%)'}
        </div>

        <div class="exam-stats-grid">
          <div class="exam-stat-tile">
            <div style="color: var(--text-muted); font-size: 0.78rem;">TOTAL MARKS</div>
            <div style="font-size: clamp(1.25rem, 2.5vw, 1.6rem); font-weight: bold; color: var(--accent);">${sc.totalMarks} / 100</div>
          </div>
          <div class="exam-stat-tile">
            <div style="color: var(--text-muted); font-size: 0.78rem;">CORRECT (+1.0)</div>
            <div style="font-size: clamp(1.25rem, 2.5vw, 1.6rem); font-weight: bold; color: var(--success);">${sc.correct}</div>
          </div>
          <div class="exam-stat-tile">
            <div style="color: var(--text-muted); font-size: 0.78rem;">WRONG (-0.33)</div>
            <div style="font-size: clamp(1.25rem, 2.5vw, 1.6rem); font-weight: bold; color: var(--danger);">${sc.wrong}</div>
          </div>
          <div class="exam-stat-tile">
            <div style="color: var(--text-muted); font-size: 0.78rem;">UNATTEMPTED</div>
            <div style="font-size: clamp(1.25rem, 2.5vw, 1.6rem); font-weight: bold; color: var(--text-secondary);">${sc.unattempted}</div>
          </div>
        </div>

        <div style="text-align: center; margin-bottom: 2rem;">
          <button class="btn-primary" id="btn-retake-exam">Retake New Mock CBT</button>
        </div>

        <h3 style="color: var(--text-primary); margin-bottom: 1rem;">Detailed Question-by-Question Review:</h3>
        <div class="quiz-container">
    `;

    state.exam.questions.forEach((q, idx) => {
      const userAns = state.exam.userAnswers[idx];
      const isCorrect = userAns === q.answer;
      const wasAttempted = userAns !== undefined;

      html += `
        <div class="q-card" style="border-left: 5px solid ${!wasAttempted ? 'var(--text-muted)' : isCorrect ? 'var(--success)' : 'var(--danger)'};">
          <div class="q-header">
            <span class="q-badge">Q.${idx + 1} &bull; ${q.id}</span>
            <span style="font-size:0.8rem; font-weight:bold; color: ${!wasAttempted ? 'var(--text-muted)' : isCorrect ? 'var(--success)' : 'var(--danger)'};">
              ${!wasAttempted ? 'UNATTEMPTED (0 Marks)' : isCorrect ? '+1.0 MARKS' : '-0.33 MARKS'}
            </span>
          </div>
          <div class="q-text">${formatInlineRichText(q.question)}</div>
          <div class="options-grid">
            ${q.options.map((opt, optIdx) => {
              let optClass = '';
              if (optIdx === q.answer) optClass = 'show-correct';
              if (userAns === optIdx && optIdx !== q.answer) optClass = 'selected-wrong';
              return `
                <div class="option-btn ${optClass}" style="cursor: default;">
                  <strong>${String.fromCharCode(65 + optIdx)}.</strong> <span class="option-text">${formatInlineRichText(opt)}</span>
                </div>
              `;
            }).join('')}
          </div>
          <div class="q-explanation">
            <strong>Explanation:</strong> ${formatInlineRichText(q.explanation)}
          </div>
        </div>
      `;
    });

    html += `</div></div>`;
    el.mainContent.innerHTML = html;

    document.getElementById('btn-retake-exam')?.addEventListener('click', startExam);
  }

  // --- VIEW 5: DEPRECATED VS MODERN TECHNOLOGY MATRIX (Topic-Scoped) ---
  function renderDeprecatedMatrix() {
    const topic = getCurrentTopic();
    if (!topic) return;

    const extras = state.topicExtras[topic.id] || {};
    const comparisons = [];

    if (topic.deprecated_vs_modern) {
      comparisons.push({
        domain: "Primary Syllabus Shift",
        deprecated: topic.deprecated_vs_modern.deprecated_practice,
        modern: topic.deprecated_vs_modern.modern_practice,
        reason: topic.deprecated_vs_modern.transition_notes || "Aligned to Railway Board Centralized CBT/TBT Syllabus."
      });
    }

    if (Array.isArray(extras.comparisons)) {
      comparisons.push(...extras.comparisons);
    }

    let html = renderTopicContextBanner(
      topic,
      `Deprecated vs Modern (${comparisons.length})`,
      ''
    );

    html += `
      <div style="display: flex; flex-direction: column; gap: 1.25rem;">
        ${comparisons.map(item => `
          <div class="matrix-card">
            <div style="font-weight: 700; color: var(--accent); font-size: 1.08rem; margin-bottom: 0.75rem;">
              ${formatInlineRichText(item.domain)}
            </div>
            <div class="matrix-comparison-grid">
              <div style="background: rgba(239, 68, 68, 0.1); border-left: 4px solid var(--danger); padding: 0.85rem; border-radius: 6px;">
                <strong style="color: var(--danger); font-size: 0.83rem; display: block; margin-bottom: 0.25rem;">DEPRECATED / OUTDATED:</strong>
                <span style="font-size: 0.9rem; color: var(--text-primary);">${formatInlineRichText(item.deprecated)}</span>
              </div>
              <div style="background: rgba(16, 185, 129, 0.1); border-left: 4px solid var(--success); padding: 0.85rem; border-radius: 6px;">
                <strong style="color: var(--success); font-size: 0.83rem; display: block; margin-bottom: 0.25rem;">CURRENT ENTERPRISE STANDARD:</strong>
                <span style="font-size: 0.9rem; color: var(--text-primary);">${formatInlineRichText(item.modern)}</span>
              </div>
            </div>
            <div style="font-size: 0.85rem; color: var(--text-secondary);">
              <strong>Exam Evaluation Note:</strong> ${formatInlineRichText(item.reason)}
            </div>
          </div>
        `).join('')}
      </div>
    `;

    if (topic.syllabus_links_audit && topic.syllabus_links_audit.length > 0) {
      html += `
        <div class="info-section-card" style="margin-top: 1.25rem;">
          <div style="font-weight: 700; color: var(--purple); font-size: 0.95rem; margin-bottom: 0.5rem;">
            🔍 SYLLABUS EXTERNAL LINKS &amp; RETIRED STANDARDS AUDIT
          </div>
          <div class="table-scroll-wrap">
            <table style="width: 100%; min-width: 580px; border-collapse: collapse; font-size: 0.84rem;">
              <thead>
                <tr style="background: var(--bg-tertiary); color: var(--text-primary); text-align: left;">
                  <th style="padding: 0.6rem; border: 1px solid var(--border);">Syllabus Topic</th>
                  <th style="padding: 0.6rem; border: 1px solid var(--border);">Legacy Link in PDF</th>
                  <th style="padding: 0.6rem; border: 1px solid var(--border);">Status</th>
                  <th style="padding: 0.6rem; border: 1px solid var(--border);">Modern Replacement</th>
                </tr>
              </thead>
              <tbody>
                ${topic.syllabus_links_audit.map(item => `
                  <tr>
                    <td style="padding: 0.6rem; border: 1px solid var(--border); font-weight: 600;">${formatInlineRichText(item.syllabus_topic)}</td>
                    <td style="padding: 0.6rem; border: 1px solid var(--border); font-family: var(--mono); font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(item.syllabus_url)}</td>
                    <td style="padding: 0.6rem; border: 1px solid var(--border);">
                      <span style="display: inline-block; padding: 0.15rem 0.45rem; border-radius: 4px; font-size: 0.72rem; font-weight: 700; background: ${
                        item.status.includes('DEFUNCT') || item.status.includes('SHUT DOWN') ? 'rgba(239, 68, 68, 0.15); color: var(--danger);' :
                        item.status.includes('Acquired') || item.status.includes('Retired') ? 'rgba(245, 158, 11, 0.15); color: var(--warning);' :
                        'rgba(16, 185, 129, 0.15); color: var(--success);'
                      }">${escapeHtml(item.status)}</span>
                    </td>
                    <td style="padding: 0.6rem; border: 1px solid var(--border); color: var(--text-secondary);">
                      ${formatInlineRichText(item.audit_analysis)}<br>
                      <a href="${item.modern_replacement_url}" target="_blank" rel="noopener noreferrer" style="color: var(--accent); text-decoration: underline; font-weight: 600;">Active Official Portal ↗</a>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    el.mainContent.innerHTML = html;
    attachTopicContextHandlers(topic);
  }

  // --- VIEW 6: FLASHCARDS RAPID RECALL (Topic-Scoped) ---
  function renderFlashcards() {
    const topic = getCurrentTopic();
    if (!topic) return;

    const extras = state.topicExtras[topic.id] || {};
    const flashcards = (extras.flashcards && extras.flashcards.length > 0)
      ? extras.flashcards
      : topic.key_concepts.map((c, idx) => ({
          q: `${topic.title} — Key Concept #${idx + 1}`,
          a: c
        }));

    if (state.flashcardIndex >= flashcards.length) {
      state.flashcardIndex = 0;
    }
    const card = flashcards[state.flashcardIndex % flashcards.length];

    let html = renderTopicContextBanner(
      topic,
      `Flashcards (${flashcards.length} Cards)`,
      ''
    );

    html += `
      <div class="flashcard-wrapper">
        <p style="color: var(--text-secondary); margin-bottom: 1.25rem;">
          Card <strong>${state.flashcardIndex + 1}</strong> of <strong>${flashcards.length}</strong> &bull; Tap card or press Space to flip
        </p>

        <div id="flashcard-box" class="flashcard-box" role="button" tabindex="0" aria-label="Flip flashcard">
          <div style="font-size: clamp(1.05rem, 2.2vw, 1.25rem); font-weight: 600; color: ${state.flashcardFlipped ? 'var(--success)' : 'var(--text-primary)'};">
            ${formatInlineRichText(state.flashcardFlipped ? card.a : card.q)}
            <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 1rem; font-weight: normal;">
              ${state.flashcardFlipped ? '(Answer — Tap / Click to see Question)' : '(Question — Tap / Click to reveal Answer)'}
            </div>
          </div>
        </div>

        <div class="flashcard-controls">
          <button class="btn-secondary" id="btn-fc-prev">← Previous</button>
          <button class="btn-primary" id="btn-fc-flip">Flip Card</button>
          <button class="btn-secondary" id="btn-fc-next">Next →</button>
        </div>
      </div>
    `;

    el.mainContent.innerHTML = html;
    attachTopicContextHandlers(topic);

    const box = document.getElementById('flashcard-box');
    box?.addEventListener('click', () => {
      state.flashcardFlipped = !state.flashcardFlipped;
      renderFlashcards();
    });
    box?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        state.flashcardFlipped = !state.flashcardFlipped;
        renderFlashcards();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        state.flashcardIndex = (state.flashcardIndex - 1 + flashcards.length) % flashcards.length;
        state.flashcardFlipped = false;
        renderFlashcards();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        state.flashcardIndex = (state.flashcardIndex + 1) % flashcards.length;
        state.flashcardFlipped = false;
        renderFlashcards();
      }
    });

    document.getElementById('btn-fc-flip')?.addEventListener('click', () => {
      state.flashcardFlipped = !state.flashcardFlipped;
      renderFlashcards();
    });

    document.getElementById('btn-fc-prev')?.addEventListener('click', () => {
      state.flashcardIndex = (state.flashcardIndex - 1 + flashcards.length) % flashcards.length;
      state.flashcardFlipped = false;
      renderFlashcards();
    });

    document.getElementById('btn-fc-next')?.addEventListener('click', () => {
      state.flashcardIndex = (state.flashcardIndex + 1) % flashcards.length;
      state.flashcardFlipped = false;
      renderFlashcards();
    });
  }

  // --- HTML ESCAPE HELPER ---
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // --- OFFLINE LATEX MATH RENDERER ---
  const LATEX_SYMBOLS = {
    alpha: 'α',
    Omega: 'Ω',
    Theta: 'Θ',
    sigma: 'σ',
    pi: 'π',
    bowtie: '⋈',
    infty: '∞',
    le: '≤',
    ge: '≥',
    ne: '≠',
    approx: '≈',
    times: '×',
    cdot: '·',
    oplus: '⊕',
    in: '∈',
    implies: '⟹',
    to: '→',
    cup: '∪',
    cap: '∩',
    div: '÷',
    lfloor: '⌊',
    rfloor: '⌋',
    sum: '∑'
  };

  const LATEX_FUNCTIONS = new Set(['log', 'max', 'deg']);

  function renderLatexToHtml(tex, isDisplay) {
    const src = String(tex || '').trim();
    let pos = 0;

    function skipWhitespace() {
      while (pos < src.length && /\s/.test(src[pos])) pos++;
    }

    function readBracedRaw() {
      skipWhitespace();
      if (src[pos] !== '{') return readAtomRaw();
      pos++; // skip '{'
      let depth = 1;
      let out = '';
      while (pos < src.length && depth > 0) {
        const ch = src[pos++];
        if (ch === '\\' && pos < src.length) {
          const next = src[pos++];
          if (next === '%' || next === '{' || next === '}') {
            out += next;
          } else {
            out += '\\' + next;
          }
        } else if (ch === '{') {
          depth++;
          out += ch;
        } else if (ch === '}') {
          depth--;
          if (depth > 0) out += ch;
        } else {
          out += ch;
        }
      }
      return out;
    }

    function readAtomRaw() {
      skipWhitespace();
      if (pos >= src.length) return '';
      if (src[pos] === '\\') {
        pos++;
        if (pos < src.length && /[a-zA-Z]/.test(src[pos])) {
          let name = '';
          while (pos < src.length && /[a-zA-Z]/.test(src[pos])) name += src[pos++];
          return '\\' + name;
        }
        return pos < src.length ? src[pos++] : '';
      }
      return src[pos++];
    }

    function parseArg() {
      skipWhitespace();
      if (pos >= src.length) return '';
      if (src[pos] === '{') {
        pos++;
        return parseSequence('}');
      }
      return parsePrimary();
    }

    function parsePrimary() {
      if (pos >= src.length) return '';
      const ch = src[pos];

      if (ch === '{') {
        pos++;
        return parseSequence('}');
      }

      if (ch === '\\') {
        pos++;
        if (pos >= src.length) return '';
        if (!/[a-zA-Z]/.test(src[pos])) {
          const sym = src[pos++];
          return escapeHtml(sym);
        }
        let cmd = '';
        while (pos < src.length && /[a-zA-Z]/.test(src[pos])) cmd += src[pos++];

        if (cmd === 'text') {
          const txt = readBracedRaw();
          return `<span class="math-text">${escapeHtml(txt)}</span>`;
        }
        if (cmd === 'frac') {
          const num = parseArg();
          const den = parseArg();
          return `<span class="math-frac"><span class="math-frac-num">${num}</span><span class="math-frac-den">${den}</span></span>`;
        }
        if (cmd === 'binom') {
          const top = parseArg();
          const bot = parseArg();
          return `<span class="math-binom"><span class="math-paren">(</span><span class="math-binom-stack"><span>${top}</span><span>${bot}</span></span><span class="math-paren">)</span></span>`;
        }
        if (cmd === 'sqrt') {
          const body = parseArg();
          return `<span class="math-sqrt"><span class="math-sqrt-sign">√</span><span class="math-sqrt-body">${body}</span></span>`;
        }
        if (cmd === 'pmod') {
          const modArg = parseArg();
          return `<span class="math-fn"> (mod ${modArg})</span>`;
        }
        if (LATEX_FUNCTIONS.has(cmd)) {
          return `<span class="math-fn">${cmd}</span>`;
        }
        if (cmd === 'sum') {
          return { isSum: true };
        }
        if (Object.prototype.hasOwnProperty.call(LATEX_SYMBOLS, cmd)) {
          return `<span class="math-op">${LATEX_SYMBOLS[cmd]}</span>`;
        }
        return escapeHtml(cmd);
      }

      if (/[a-zA-Z]/.test(ch)) {
        let word = '';
        while (pos < src.length && /[a-zA-Z]/.test(src[pos])) word += src[pos++];
        if (word.length <= 2) {
          return `<var class="math-var">${escapeHtml(word)}</var>`;
        }
        return `<span class="math-ident">${escapeHtml(word)}</span>`;
      }

      if (/[0-9]/.test(ch)) {
        let num = '';
        while (pos < src.length && /[0-9]/.test(src[pos])) num += src[pos++];
        return escapeHtml(num);
      }

      pos++;
      if (ch === '-') return '&minus;';
      return escapeHtml(ch);
    }

    function parseAtomWithScripts() {
      const base = parsePrimary();
      let sub = null;
      let sup = null;

      while (true) {
        const saved = pos;
        skipWhitespace();
        if (pos < src.length && (src[pos] === '_' || src[pos] === '^')) {
          const kind = src[pos++];
          const scriptHtml = parseArg();
          if (kind === '_') sub = scriptHtml;
          else sup = scriptHtml;
        } else {
          pos = saved;
          break;
        }
      }

      if (base && typeof base === 'object' && base.isSum) {
        if (isDisplay && (sub !== null || sup !== null)) {
          return `<span class="math-sum-display"><span class="math-sum-sup">${sup || ''}</span><span class="math-sum-sym">∑</span><span class="math-sum-sub">${sub || ''}</span></span>`;
        }
        let html = '<span class="math-op">∑</span>';
        if (sub !== null) html += `<sub>${sub}</sub>`;
        if (sup !== null) html += `<sup>${sup}</sup>`;
        return html;
      }

      let html = base;
      if (sub !== null) html += `<sub>${sub}</sub>`;
      if (sup !== null) html += `<sup>${sup}</sup>`;
      return html;
    }

    function parseSequence(stopChar) {
      let out = '';
      while (pos < src.length) {
        if (stopChar && src[pos] === stopChar) {
          pos++;
          break;
        }
        if (/\s/.test(src[pos])) {
          while (pos < src.length && /\s/.test(src[pos])) pos++;
          if (out && pos < src.length && src[pos] !== stopChar) {
            out += ' ';
          }
          continue;
        }
        out += parseAtomWithScripts();
      }
      return out;
    }

    const rendered = parseSequence(null);
    return isDisplay
      ? `<div class="math-block">${rendered}</div>`
      : `<span class="math-inline">${rendered}</span>`;
  }

  function extractAndRenderMath(text, store, prefix) {
    let out = text;
    // Preserve Excel-style absolute cell references (e.g. $A$1) as literal text
    out = out.replace(/\$[A-Za-z]+\$\d+/g, (match) => {
      const idx = store.length;
      store.push(escapeHtml(match));
      return `${prefix}${idx}@@`;
    });
    // Display math $$...$$
    out = out.replace(/\$\$([\s\S]*?)\$\$/g, (_, tex) => {
      const idx = store.length;
      store.push(renderLatexToHtml(tex, true));
      return `${prefix}${idx}@@`;
    });
    // Inline math $...$
    out = out.replace(/\$([^$\n]+)\$/g, (_, tex) => {
      const idx = store.length;
      store.push(renderLatexToHtml(tex, false));
      return `${prefix}${idx}@@`;
    });
    return out;
  }

  // --- INLINE RICH TEXT HELPER (Inline Code + Math + Safe HTML Escape) ---
  function formatInlineRichText(str) {
    if (str === null || str === undefined) return '';
    let res = String(str);

    const inlineCodes = [];
    res = res.replace(/`([^`]+)`/g, (_, code) => {
      const idx = inlineCodes.length;
      inlineCodes.push(`<code class="inline-code">${escapeHtml(code)}</code>`);
      return `@@INLINE_CODE_${idx}@@`;
    });

    const mathItems = [];
    res = extractAndRenderMath(res, mathItems, '@@MATH_ITEM_');

    res = escapeHtml(res);

    res = res.replace(/@@MATH_ITEM_(\d+)@@/g, (_, idx) => mathItems[idx]);
    res = res.replace(/@@INLINE_CODE_(\d+)@@/g, (_, idx) => inlineCodes[idx]);
    return res;
  }

  // --- ADVANCED MARKDOWN FORMATTER HELPER ---
  function formatMarkdown(md) {
    if (!md) return '';
    let res = md;

    // Extract fenced code blocks first so markdown/HTML/math rules don't corrupt diagrams or code
    const codeBlocks = [];
    res = res.replace(/```([a-z]*)\n([\s\S]*?)```/g, (_, lang, body) => {
      const idx = codeBlocks.length;
      codeBlocks.push(`<pre><code class="language-${lang}">${escapeHtml(body)}</code></pre>`);
      return `@@CODE_BLOCK_${idx}@@`;
    });

    // Extract inline code before HTML/markdown/math replacements
    const inlineCodes = [];
    res = res.replace(/`([^`]+)`/g, (_, code) => {
      const idx = inlineCodes.length;
      inlineCodes.push(`<code class="inline-code">${escapeHtml(code)}</code>`);
      return `@@INLINE_CODE_${idx}@@`;
    });

    // Extract and render math expressions before markdown transformations
    const mathItems = [];
    res = extractAndRenderMath(res, mathItems, '@@MATH_ITEM_');

    // Headers
    res = res.replace(/^#### (.*$)/gim, '<h4 style="color:var(--text-primary);margin:1.2rem 0 0.5rem;font-size:1rem;">$1</h4>');
    res = res.replace(/^### (.*$)/gim, '<h3 style="color:var(--accent);margin:1.5rem 0 0.6rem;font-size:1.15rem;border-bottom:1px solid var(--border);padding-bottom:0.3rem;">$1</h3>');
    res = res.replace(/^## (.*$)/gim, '<h2 style="color:var(--accent);margin:1.8rem 0 0.8rem;font-size:1.35rem;">$1</h2>');
    res = res.replace(/^# (.*$)/gim, '<h1 style="color:var(--accent);margin:2rem 0 1rem;font-size:1.5rem;">$1</h1>');
    // Bold
    res = res.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    // Links [text](url)
    res = res.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:var(--accent);text-decoration:underline;">$1 ↗</a>');
    // Lists
    res = res.replace(/^\s*-\s+(.*$)/gim, '<li>$1</li>');
    
    // Robust Table Processing
    const lines = res.split('\n');
    let inTable = false;
    let tableBuffer = [];
    let newLines = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line.startsWith('|') && line.endsWith('|')) {
        if (line.includes('---')) {
          continue;
        }
        if (!inTable) {
          inTable = true;
          tableBuffer = [];
        }
        const cells = line.split('|').slice(1, -1);
        const isHeader = tableBuffer.length === 0;
        const tag = isHeader ? 'th' : 'td';
        const cellStyle = isHeader 
          ? 'padding:0.6rem 0.8rem;border:1px solid var(--border);background:var(--bg-tertiary);color:var(--text-primary);font-weight:700;text-align:left;'
          : 'padding:0.6rem 0.8rem;border:1px solid var(--border);text-align:left;';
        const rowHtml = '<tr>' + cells.map(c => `<${tag} style="${cellStyle}">${c.trim()}</${tag}>`).join('') + '</tr>';
        tableBuffer.push(rowHtml);
      } else {
        if (inTable) {
          newLines.push('<div class="table-scroll-wrap" style="margin:1.2rem 0;"><table style="width:100%;border-collapse:collapse;background:var(--bg-card);border:1px solid var(--border);border-radius:6px;font-size:0.88rem;">' + tableBuffer.join('') + '</table></div>');
          inTable = false;
          tableBuffer = [];
        }
        newLines.push(lines[i]);
      }
    }
    if (inTable) {
      newLines.push('<div class="table-scroll-wrap" style="margin:1.2rem 0;"><table style="width:100%;border-collapse:collapse;background:var(--bg-card);border:1px solid var(--border);border-radius:6px;font-size:0.88rem;">' + tableBuffer.join('') + '</table></div>');
    }
    
    res = newLines.join('\n');
    // Paragraph breaks
    res = res.replace(/\n\n/g, '<br><br>');

    // Restore math, inline code, and fenced code blocks
    res = res.replace(/@@MATH_ITEM_(\d+)@@/g, (_, idx) => mathItems[idx]);
    res = res.replace(/@@INLINE_CODE_(\d+)@@/g, (_, idx) => inlineCodes[idx]);
    res = res.replace(/@@CODE_BLOCK_(\d+)@@/g, (_, idx) => codeBlocks[idx]);
    return res;
  }

  // Auto-init on load
  window.addEventListener('DOMContentLoaded', init);

})();
