(() => {
    const SHORT_LABELS = {
        'Documentaries — founders, startups & industry': 'Founders',
        'Feature films & biopics': 'Films',
        'Documentaries — open source & software history': 'Open source',
        'Documentaries — scandals, privacy & cybersecurity': 'Cyber',
        'Documentaries — AI, data & the connected world': 'AI & data',
        'TV series & miniseries': 'TV',
        'Developer culture — framework & language docs': 'Dev docs',
        'Suggested viewing paths': 'Paths',
    };

    function slugify(text) {
        return String(text)
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'item';
    }

    function parseMarkdownLink(cell) {
        const m = String(cell).match(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/);
        if (m) return { label: m[1], url: m[2] };
        return { label: String(cell).trim(), url: null };
    }

    function parseInlineMarkdown(text) {
        let html = String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
        html = html.replace(
            /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
            '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
        );
        html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
        return html;
    }

    function parseCatalogMarkdown(markdown) {
        const lines = String(markdown).split(/\r\n|\n|\r/);
        let title = 'Tech Movie List';
        let intro = '';
        const sections = [];
        const entriesById = {};
        let current = null;
        let i = 0;

        while (i < lines.length) {
            const trimmed = lines[i].trim();

            if (trimmed === '' || trimmed === '---') {
                i += 1;
                continue;
            }

            let m = trimmed.match(/^#\s+(.+)$/);
            if (m) {
                title = m[1].trim();
                i += 1;
                continue;
            }

            m = trimmed.match(/^##\s+(.+)$/);
            if (m) {
                if (current) sections.push(current);
                const sectionTitle = m[1].trim();
                current = {
                    id: slugify(sectionTitle),
                    title: sectionTitle,
                    short: SHORT_LABELS[sectionTitle] || sectionTitle,
                    intro: '',
                    items: [],
                    blocks: [],
                };
                i += 1;
                continue;
            }

            if (!current) {
                const para = [trimmed];
                i += 1;
                while (i < lines.length) {
                    const next = lines[i].trim();
                    if (next === '' || next === '---' || /^#{1,6}\s+/.test(next)) break;
                    para.push(next);
                    i += 1;
                }
                intro = `${intro} ${para.join(' ')}`.trim();
                continue;
            }

            if (trimmed.includes('|') && i + 1 < lines.length && /^\|?\s*-+/.test(lines[i + 1].trim())) {
                i += 2;
                while (
                    i < lines.length &&
                    lines[i].trim().includes('|') &&
                    !/^\|?\s*-{3,}/.test(lines[i].trim())
                ) {
                    const cells = lines[i]
                        .trim()
                        .replace(/^\|/, '')
                        .replace(/\|$/, '')
                        .split('|')
                        .map((c) => c.trim());
                    i += 1;
                    if (cells.length < 2) continue;

                    const link = parseMarkdownLink(cells[0]);
                    const year = cells[1] || '';
                    const notes = cells[2] || '';
                    let id = slugify(`${link.label}-${year}`);
                    let suffix = 2;
                    const baseId = id;
                    while (entriesById[id]) {
                        id = `${baseId}-${suffix}`;
                        suffix += 1;
                    }

                    const entry = {
                        id,
                        title: link.label,
                        url: link.url,
                        year,
                        notes,
                        section: current.title,
                    };
                    current.items.push(entry);
                    entriesById[id] = entry;
                }
                continue;
            }

            m = trimmed.match(/^[-*]\s+(.+)$/);
            if (m) {
                const items = [];
                while (i < lines.length) {
                    const lm = lines[i].trim().match(/^[-*]\s+(.+)$/);
                    if (!lm) break;
                    items.push(lm[1]);
                    i += 1;
                }
                current.blocks.push({ type: 'ul', items });
                continue;
            }

            m = trimmed.match(/^\d+\.\s+(.+)$/);
            if (m) {
                const items = [];
                while (i < lines.length) {
                    const lm = lines[i].trim().match(/^\d+\.\s+(.+)$/);
                    if (!lm) break;
                    items.push(lm[1]);
                    i += 1;
                }
                current.blocks.push({ type: 'ol', items });
                continue;
            }

            const para = [trimmed];
            i += 1;
            while (i < lines.length) {
                const next = lines[i].trim();
                if (
                    next === '' ||
                    next === '---' ||
                    /^#{1,6}\s+/.test(next) ||
                    /^[-*]\s+/.test(next) ||
                    /^\d+\.\s+/.test(next) ||
                    (next.includes('|') &&
                        i + 1 < lines.length &&
                        /^\|?\s*-+/.test(lines[i + 1].trim()))
                ) {
                    break;
                }
                para.push(next);
                i += 1;
            }
            current.blocks.push({ type: 'p', text: para.join(' ') });
        }

        if (current) sections.push(current);

        return { title, intro, sections, entriesById };
    }

    async function loadCatalog(path = 'data/catalog.md') {
        const res = await fetch(path, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`Could not load catalog (${res.status}).`);
        const markdown = await res.text();
        return parseCatalogMarkdown(markdown);
    }

    window.TML = window.TML || {};
    window.TML.slugify = slugify;
    window.TML.parseInlineMarkdown = parseInlineMarkdown;
    window.TML.parseCatalogMarkdown = parseCatalogMarkdown;
    window.TML.loadCatalog = loadCatalog;
})();
