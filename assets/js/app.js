(() => {
    const PLAY_ICON =
        '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3.2 1.6v8.8l7.2-4.4L3.2 1.6z"/></svg>';

    const appRoot = document.getElementById('app');
    if (!appRoot) return;

    const catalogUrl = document.body.dataset.catalogUrl || 'data/catalog.md';

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function titleCell(item) {
        const label = escapeHtml(item.title);
        if (item.url) {
            return `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
        }
        return label;
    }

    function renderBlocks(blocks) {
        return blocks
            .map((block) => {
                if (block.type === 'p') {
                    return `<p>${TML.parseInlineMarkdown(block.text)}</p>`;
                }
                if (block.type === 'ul') {
                    return `<ul>${block.items.map((li) => `<li>${TML.parseInlineMarkdown(li)}</li>`).join('')}</ul>`;
                }
                if (block.type === 'ol') {
                    return `<ol>${block.items.map((li) => `<li>${TML.parseInlineMarkdown(li)}</li>`).join('')}</ol>`;
                }
                return '';
            })
            .join('');
    }

    function render(catalog) {
        const total = Object.keys(catalog.entriesById).length;

        appRoot.innerHTML = `
<header class="tml-top">
  <div class="container tml-top-inner">
    <a class="tml-brand" href="#">
      <span class="tml-circle">${PLAY_ICON}</span>
      <span class="tml-brand-name">${escapeHtml(catalog.title)}</span>
    </a>
    <input id="searchInput" class="tml-search" type="search" placeholder="Search…" aria-label="Search titles" autocomplete="off">
  </div>
</header>

<main class="container tml-main">
  <div class="tml-hero">
    <h1>${escapeHtml(catalog.title)}</h1>
    <p>${escapeHtml(catalog.intro || 'A community-curated catalog of films, series, and documentaries about startups, software, and Silicon Valley.')}</p>
    <div class="tml-meta"><strong data-count>${total}</strong> titles</div>
  </div>

  <nav class="tml-jump" aria-label="Sections">
    ${catalog.sections.map((s) => `<a href="#${escapeHtml(s.id)}">${escapeHtml(s.short)}</a>`).join('')}
  </nav>

  ${catalog.sections
      .map((section) => {
          const list =
              section.items.length === 0
                  ? ''
                  : `<ul class="tml-list">
              ${section.items
                  .map((item) => {
                      const search = `${item.title} ${item.year} ${item.notes} ${section.title}`.toLowerCase();
                      return `<li class="tml-item" data-search="${escapeHtml(search)}">
                  <div class="tml-item-main">
                    ${titleCell(item)}
                    <span class="tml-year">${escapeHtml(item.year)}</span>
                  </div>
                  <p class="tml-notes">${escapeHtml(item.notes)}</p>
                </li>`;
                  })
                  .join('')}
            </ul>
            <p class="tml-empty" data-empty-filter hidden>No titles match this search.</p>`;

          const blocks =
              section.blocks.length === 0
                  ? ''
                  : `<div class="tml-blocks">${renderBlocks(section.blocks)}</div>`;

          return `<section class="tml-section" id="${escapeHtml(section.id)}">
            <h2>${escapeHtml(section.title)}</h2>
            ${list}
            ${blocks}
          </section>`;
      })
      .join('')}

  <footer class="tml-footer">
    <div>
      <div class="tml-footer-label">Created by</div>
      <a class="tml-credit" href="https://esteem.africa" target="_blank" rel="noopener noreferrer">
        <img src="assets/img/esteem-icon.png" width="40" height="40" alt="">
        <div>
          <p class="tml-credit-name">Ian Ssuuna</p>
          <p class="tml-credit-meta">Esteem Ventures Ltd</p>
        </div>
      </a>
    </div>
    <div class="tml-sponsor">
      <div class="tml-footer-label">Sponsor</div>
      <a href="https://unseen.africa" target="_blank" rel="noopener noreferrer">
        <img src="assets/img/unseen-entertainment-logo.png" alt="Unseen Entertainment">
      </a>
    </div>
    <p class="tml-oss">
      Open list · source in <code>data/catalog.md</code> · contribute via pull request
    </p>
  </footer>
</main>`;

        const searchInput = document.getElementById('searchInput');
        if (!searchInput) return;

        searchInput.addEventListener('input', () => {
            const q = searchInput.value.trim().toLowerCase();
            document.querySelectorAll('.tml-section').forEach((section) => {
                const items = section.querySelectorAll('.tml-item');
                if (!items.length) return;

                let visible = 0;
                items.forEach((item) => {
                    const match = !q || (item.dataset.search || '').includes(q);
                    item.hidden = !match;
                    if (match) visible += 1;
                });

                const empty = section.querySelector('[data-empty-filter]');
                if (empty) empty.hidden = !(q && visible === 0);
            });
        });
    }

    TML.loadCatalog(catalogUrl)
        .then((catalog) => {
            document.title = catalog.title;
            render(catalog);
        })
        .catch((err) => {
            appRoot.innerHTML = `<div class="container loading">
                <p><strong>Could not load the list.</strong></p>
                <p>${escapeHtml(err.message || 'Unknown error')}</p>
            </div>`;
        });
})();
