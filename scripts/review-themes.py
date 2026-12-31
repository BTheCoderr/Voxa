#!/usr/bin/env python3
"""Counts complaint themes in docs/strategy/COMPETITOR_REVIEW_EVIDENCE.csv."""
import collections
import csv
import pathlib

FILE = pathlib.Path(__file__).parent.parent / 'docs/strategy/COMPETITOR_REVIEW_EVIDENCE.csv'
AI_SPEAKING = {'Speak', 'Praktika', 'Loora', 'ELSA Speak', 'Talkpal', 'Jumpspeak'}
MONEY = {'billing', 'trial', 'refund', 'cancel'}

rows = list(csv.DictReader(FILE.open(newline='')))
low = [row for row in rows if row['stars'] and float(row['stars']) <= 3]


def show(title, group):
    themes = [set(row['themes'].split(';')) for row in group]
    counts = collections.Counter(theme for found in themes for theme in found)
    counts['any money theme'] = sum(bool(MONEY & found) for found in themes)
    print(f'\n{title}: {len(group)} reviews')
    for theme, count in counts.most_common(16):
        print(f'  {theme:20} {count:4}  {count / len(group):.0%}')


print(f'{len(rows)} reviews, newest {max(row["review_date"] for row in rows)}')
show('3 stars or fewer, all apps', low)
show('3 stars or fewer, AI speaking apps', [row for row in low if row['competitor'] in AI_SPEAKING])
show('4 stars', [row for row in rows if row['stars'] == '4'])
