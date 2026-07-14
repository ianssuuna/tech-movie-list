#!/usr/bin/env php
<?php
declare(strict_types=1);

/**
 * Regenerates README.md from data/catalog.md so the public list stays the source of truth.
 *
 * Usage: php scripts/sync-readme.php
 */

$root = dirname(__DIR__);
require_once $root . '/includes/catalog.php';

$catalog = load_catalog($root . '/data/catalog.md');
$count = count($catalog['entries_by_id']);

$lines = [];
$lines[] = '# Tech Movie List';
$lines[] = '';
$lines[] = 'A community-curated catalog of **films, series, and documentaries** about startups, software culture, hacking, open source, and Silicon Valley.';
$lines[] = '';
$lines[] = "**{$count} titles** · MIT License · made for people who build things";
$lines[] = '';
$lines[] = '> Know a title that belongs here? Add it in [`data/catalog.md`](data/catalog.md) and open a PR.';
$lines[] = '';

foreach ($catalog['sections'] as $section) {
    $lines[] = '## ' . $section['title'];
    $lines[] = '';

    if ($section['items'] !== []) {
        foreach ($section['items'] as $item) {
            $title = $item['title'];
            $year = $item['year'];
            $notes = rtrim($item['notes'], " \t.");
            if (!empty($item['url'])) {
                $titleMd = '[' . $title . '](' . $item['url'] . ')';
            } else {
                $titleMd = $title;
            }
            $lines[] = '- ' . $titleMd . ' (' . $year . ') — ' . $notes;
        }
        $lines[] = '';
        continue;
    }

    // Non-table sections (framework docs, viewing paths)
    foreach ($section['blocks'] as $block) {
        if ($block['type'] === 'p') {
            $lines[] = $block['text'];
            $lines[] = '';
        } elseif ($block['type'] === 'ul') {
            foreach ($block['items'] as $item) {
                $lines[] = '- ' . $item;
            }
            $lines[] = '';
        } elseif ($block['type'] === 'ol') {
            $n = 1;
            foreach ($block['items'] as $item) {
                $lines[] = $n . '. ' . $item;
                $n++;
            }
            $lines[] = '';
        }
    }
}

$lines[] = '---';
$lines[] = '';
$lines[] = '## Add a title';
$lines[] = '';
$lines[] = 'Edit [`data/catalog.md`](data/catalog.md) and open a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).';
$lines[] = '';
$lines[] = '## Credits';
$lines[] = '';
$lines[] = 'Created by [Ian Ssuuna](https://esteem.africa) / [Esteem Ventures Ltd](https://esteem.africa).';
$lines[] = '';
$lines[] = 'Sponsored by [Unseen Entertainment](https://unseen.africa).';
$lines[] = '';
$lines[] = '## License';
$lines[] = '';
$lines[] = '[MIT](LICENSE)';
$lines[] = '';

$readme = implode("\n", $lines);
file_put_contents($root . '/README.md', $readme);

echo "README.md updated ({$count} catalog titles).\n";
