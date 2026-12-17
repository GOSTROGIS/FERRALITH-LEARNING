/* The Ferralith Learning badge (Ferralith Learning), the brand mark of the three books.
   brand/fl-badge.svg is the master file (see brand/BRAND.md, section Ferralith Learning badge). It is read as it is, never
   recoloured or stretched: the drawing keeps its 1800 x 1650 view box and the page sets only its width.
   NAME is the organisation name used on the covers, in the document titles and in the web editions. */
const fs = require('fs'), path = require('path')

const NAME = 'Ferralith Learning'
const FILE = path.join(__dirname, '..', '..', 'brand', 'fl-badge.svg')

let raw = null
function source() {
  if (raw == null) {
    if (!fs.existsSync(FILE)) throw new Error('Ferralith Learning badge missing: ' + FILE)
    raw = fs.readFileSync(FILE, 'utf8').trim()
  }
  return raw
}

/* the badge as inline SVG, for the cover footers. Its ids all start with fl- and it appears once per book page. */
function badge() {
  return source().replace(/^<svg\b/, '<svg class="fl" width="100%"')
}

/* the badge as a data URI, for the web editions' favicon */
function badgeUri() {
  return 'data:image/svg+xml' + String.fromCharCode(59) + 'base64,' + Buffer.from(source()).toString('base64')
}

/* The title page (a right-hand page after the cover) and the copyright page on its back.
   kind is 'Textbook', 'Exercise Book' or 'Answer Key'. */
function titlePages(kind) {
  const year = 2026
  const title = '<section class="front titlepg pbr"><div class="tp-top"><div class="kicker">' + NAME + '</div>' +
    '<h1>Trades <span>Numeracy</span></h1><div class="tp-kind">' + kind + '</div><div class="bar"></div></div>' +
    '<div class="tp-foot"><div class="tp-badge">' + badge().replace('class="fl"', 'class="fl tp"') + '</div>' +
    '<p class="tp-pub">' + NAME + '<br>An imprint of Ferralith Group Inc.</p></div></section>'
  const copy = '<section class="front copypg pbp"><div class="cp">' +
    '<p><b>Trades Numeracy: ' + kind + '</b></p>' +
    '<p>&copy; ' + year + ' Ferralith Group Inc. All rights reserved.</p>' +
    '<p>No part of this book may be reproduced or transmitted in any form or by any means without written permission from the publisher, except for brief quotations in a review.</p>' +
    '<p>Published by ' + NAME + ', an imprint of Ferralith Group Inc., British Columbia, Canada.</p>' +
    '<p>ferralith.com<br>hello@ferralith.com</p>' +
    '<p>Skills for Success is the Government of Canada\u2019s skills framework. The name is used in this book to describe the skills it teaches.</p>' +
    '<p>Building code values in this book are quoted from the British Columbia Building Code 2024. The code text governs.</p>' +
    '</div></section>'
  return title + copy
}

module.exports = { NAME, badge, badgeUri, titlePages }
