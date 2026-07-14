<?php
declare(strict_types=1);

function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function slugify(string $text): string
{
    $text = strtolower(trim($text));
    $text = preg_replace('/[^a-z0-9]+/', '-', $text) ?? $text;
    return trim($text, '-') ?: 'item';
}

function inline_markdown(string $text): string
{
    $text = e($text);
    $text = preg_replace(
        '/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/',
        '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
        $text
    ) ?? $text;
    $text = preg_replace('/\*\*(.+?)\*\*/', '<strong>$1</strong>', $text) ?? $text;
    $text = preg_replace('/\*(.+?)\*/', '<em>$1</em>', $text) ?? $text;
    return $text;
}

function parse_markdown_link(string $cell): array
{
    if (preg_match('/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/', $cell, $m)) {
        return ['label' => $m[1], 'url' => $m[2]];
    }

    return ['label' => trim($cell), 'url' => null];
}

function project_root(): string
{
    return dirname(__DIR__);
}
