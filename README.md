# Ferralith Learning

Books and learning tools published by **Ferralith Group Inc.** under the
**Ferralith Learning** imprint.

## Catalogue

### Books

| Title | Formats |
|---|---|
| Skills for Success: Learner Textbook | Paperback, ebook |
| Skills for Success: Practitioner Guide | Paperback, ebook |
| Trades Numeracy: Textbook | Paperback, ebook |
| Trades Numeracy: Exercise Book (fillable) | Paperback, ebook |
| Trades Numeracy: Answer Key | Paperback, ebook |

### Apps

- **Shape Canvas**: draw, measure, unfold, and export shapes.
- **Numeracy Hub**: trades numeracy practice, calculators, and exams.

## Publishing

- Publisher: Ferralith Group Inc., British Columbia, Canada.
- Each format of each book carries its own ISBN, assigned through
  ISBN Canada (Library and Archives Canada) once the publisher account is approved.
- Print editions are produced print-on-demand. Ebook editions are
  distributed digitally.

## Repository layout

```
books/trades-numeracy/     source, BCBC plates, editions/, covers/, tools/
books/skills-for-success/  source, editions/, covers/, tools/
covers/                    shared cover generator
```

Each book folder has an `editions/` folder with the release files (PDF and
web editions) and a `covers/` folder with print and ebook covers.

## Release rules

- Ferralith Learning imprint and Ferralith Group Inc. publisher line on every
  cover, title page, copyright page, and listing.
- "Skills for Success" is used only as the descriptive name of the Government
  of Canada skills framework the books teach.
- No legacy organization name, logo, badge, or branding anywhere: covers, pages,
  headers, footers, file names, metadata, media, or app listings.
- No personal names or personal details in any edition.
- Each book's `tools/audit.py` checks source and built editions. Zero
  occurrences is the release gate.
