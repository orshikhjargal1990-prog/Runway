#!/usr/bin/env node
/* global __dirname */
// Renders src/content/legal.json into static HTML pages under docs/ so they can be
// hosted (e.g. GitHub Pages) and linked from Play Console / App Store Connect.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const legal = JSON.parse(fs.readFileSync(path.join(root, 'src/content/legal.json'), 'utf8'));
const legalTs = fs.readFileSync(path.join(root, 'src/native/legal.ts'), 'utf8');
const emailMatch = legalTs.match(/LEGAL_CONTACT_EMAIL\s*=\s*'([^']+)'/);
if (!emailMatch) throw new Error('LEGAL_CONTACT_EMAIL not found in src/native/legal.ts');
const contactEmail = emailMatch[1];

const escapeHtml = value => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const fill = value => escapeHtml(value).split('{{CONTACT_EMAIL}}').join(`<a href="mailto:${contactEmail}">${contactEmail}</a>`);

const pages = { privacy: 'privacy-policy.html', terms: 'terms.html', deleteAccount: 'delete-account.html' };

function render(doc) {
  const sections = doc.sections.map(section => `
    <section>
      <h2>${escapeHtml(section.heading)}</h2>
      <ul>${section.items.map(item => `<li>${fill(item)}</li>`).join('')}</ul>
    </section>`).join('');
  return `<!DOCTYPE html>
<html lang="mn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(doc.title)} — Runway</title>
<style>
  body { margin: 0; background: #061016; color: #D8E3E8; font: 16px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  main { max-width: 760px; margin: 0 auto; padding: 40px 20px 64px; }
  h1 { color: #fff; margin: 0 0 4px; }
  h2 { color: #B6FF2E; font-size: 18px; margin-top: 28px; }
  .updated { color: #7E9198; font-size: 13px; }
  a { color: #B6FF2E; }
  nav { margin-top: 40px; font-size: 14px; display: flex; gap: 16px; flex-wrap: wrap; }
</style>
</head>
<body>
<main>
  <h1>${escapeHtml(doc.title)}</h1>
  <p class="updated">Сүүлд шинэчилсэн: ${escapeHtml(legal.updatedAt)}</p>
  <p>${fill(doc.intro)}</p>
  ${sections}
  <nav>
    <a href="privacy-policy.html">Нууцлалын бодлого</a>
    <a href="terms.html">Үйлчилгээний нөхцөл</a>
    <a href="delete-account.html">Бүртгэл устгах</a>
  </nav>
</main>
</body>
</html>
`;
}

const outDir = path.join(root, 'docs');
fs.mkdirSync(outDir, { recursive: true });
for (const [key, file] of Object.entries(pages)) {
  fs.writeFileSync(path.join(outDir, file), render(legal[key]));
  console.log(`docs/${file}`);
}
fs.writeFileSync(path.join(outDir, 'index.html'), '<!DOCTYPE html><meta http-equiv="refresh" content="0; url=privacy-policy.html">\n');
