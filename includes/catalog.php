<?php
declare(strict_types=1);

require_once __DIR__ . '/helpers.php';

/**
 * Parse data/catalog.md into a structured catalog for Tech Movie List.
 *
 * @return array{
 *   title: string,
 *   intro: string,
 *   sections: list<array<string, mixed>>,
 *   entries_by_id: array<string, array<string, mixed>>
 * }
 */
function load_catalog(string $path): array
{
    if (!is_readable($path)) {
        throw new RuntimeException('Catalog file is not readable: ' . $path);
    }

    $markdown = file_get_contents($path);
    if ($markdown === false) {
        throw new RuntimeException('Unable to read catalog file.');
    }

    $lines = preg_split("/\r\n|\n|\r/", $markdown) ?: [];
    $title = 'Tech Movie List';
    $intro = '';
    $sections = [];
    $entriesById = [];
    $current = null;
    $i = 0;
    $n = count($lines);

    while ($i < $n) {
        $trimmed = trim($lines[$i]);

        if ($trimmed === '' || $trimmed === '---') {
            $i++;
            continue;
        }

        if (preg_match('/^#\s+(.+)$/', $trimmed, $m)) {
            $title = trim($m[1]);
            $i++;
            continue;
        }

        if (preg_match('/^##\s+(.+)$/', $trimmed, $m)) {
            if ($current !== null) {
                $sections[] = $current;
            }
            $sectionTitle = trim($m[1]);
            $current = [
                'id' => slugify($sectionTitle),
                'title' => $sectionTitle,
                'intro' => '',
                'items' => [],
                'blocks' => [],
            ];
            $i++;
            continue;
        }

        // Site intro paragraph(s) before first section
        if ($current === null) {
            $para = [$trimmed];
            $i++;
            while ($i < $n) {
                $next = trim($lines[$i]);
                if ($next === '' || $next === '---' || preg_match('/^#{1,6}\s+/', $next)) {
                    break;
                }
                $para[] = $next;
                $i++;
            }
            $intro = trim(($intro !== '' ? $intro . ' ' : '') . implode(' ', $para));
            continue;
        }

        // Markdown table → watchable entries
        if (str_contains($trimmed, '|') && $i + 1 < $n && preg_match('/^\|?\s*-+/', trim($lines[$i + 1]))) {
            $headerCells = array_map('trim', explode('|', trim($trimmed, '| ')));
            $i += 2; // skip header + separator

            while ($i < $n && str_contains(trim($lines[$i]), '|') && !preg_match('/^\|?\s*-{3,}/', trim($lines[$i]))) {
                $cells = array_map('trim', explode('|', trim($lines[$i], '| ')));
                $i++;

                if (count($cells) < 2) {
                    continue;
                }

                $link = parse_markdown_link($cells[0]);
                $year = $cells[1] ?? '';
                $notes = $cells[2] ?? '';
                $id = slugify($link['label'] . '-' . $year);

                // Avoid collisions
                $baseId = $id;
                $suffix = 2;
                while (isset($entriesById[$id])) {
                    $id = $baseId . '-' . $suffix;
                    $suffix++;
                }

                $entry = [
                    'id' => $id,
                    'title' => $link['label'],
                    'url' => $link['url'],
                    'year' => $year,
                    'notes' => $notes,
                    'section' => $current['title'],
                ];

                $current['items'][] = $entry;
                $entriesById[$id] = $entry;
            }
            continue;
        }

        // Unordered list block
        if (preg_match('/^[-*]\s+(.+)$/', $trimmed, $m)) {
            $items = [];
            while ($i < $n && preg_match('/^[-*]\s+(.+)$/', trim($lines[$i]), $lm)) {
                $items[] = $lm[1];
                $i++;
            }
            $current['blocks'][] = ['type' => 'ul', 'items' => $items];
            continue;
        }

        // Ordered list block
        if (preg_match('/^\d+\.\s+(.+)$/', $trimmed, $m)) {
            $items = [];
            while ($i < $n && preg_match('/^\d+\.\s+(.+)$/', trim($lines[$i]), $lm)) {
                $items[] = $lm[1];
                $i++;
            }
            $current['blocks'][] = ['type' => 'ol', 'items' => $items];
            continue;
        }

        // Prose paragraph
        $para = [$trimmed];
        $i++;
        while ($i < $n) {
            $next = trim($lines[$i]);
            if (
                $next === ''
                || $next === '---'
                || preg_match('/^#{1,6}\s+/', $next)
                || preg_match('/^[-*]\s+/', $next)
                || preg_match('/^\d+\.\s+/', $next)
                || (str_contains($next, '|') && $i + 1 < $n && preg_match('/^\|?\s*-+/', trim($lines[$i + 1])))
            ) {
                break;
            }
            $para[] = $next;
            $i++;
        }
        $current['blocks'][] = ['type' => 'p', 'text' => implode(' ', $para)];
    }

    if ($current !== null) {
        $sections[] = $current;
    }

    return [
        'title' => $title,
        'intro' => $intro,
        'sections' => $sections,
        'entries_by_id' => $entriesById,
    ];
}
