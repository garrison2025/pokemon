import assert from 'node:assert/strict';
export function publicToolHtml(html,route){
 assert.match(html,/<meta name="robots" content="noindex,nofollow"\s*\/?\s*>/);
 assert.match(html,/<meta name="atlas-static-catalog"/);
 assert.match(html,/<meta name="atlas-static-evolution"/);
 assert.doesNotMatch(html,/<link[^>]+rel="canonical"/);
 const tags='<link rel="canonical" href="'+route.canonical+'"><meta property="og:url" content="'+route.canonical+'"><meta name="atlas-release-profile" content="public">';
 return html.replace(/<meta name="robots" content="noindex,nofollow"\s*\/?\s*>/,'<meta name="robots" content="'+(route.indexReady?'index,follow':'noindex,follow')+'">').replace('</head>',tags+'</head>').replace('<strong>Preview</strong> · Fictional species data where required; no official artwork.','<strong>Independent reference tool</strong> · Loading versioned game data; no official artwork.').replace('Choosing Load game data is your explicit request to download a pinned set of PokéAPI source CSV files from GitHub; your browser normalizes game data locally and caches it on this device. GitHub receives the download requests. Loading evolution conditions makes eight further source requests on demand for the current page session. No official art, sounds or descriptions are included. This is a local review mode, not a commercial rights approval.','Versioned PokéAPI data loads from this website and is cached on your device. Evolution conditions are loaded from this website on demand. The optional GO data source is external. No official artwork, sounds or descriptions are included.').replace('Optional browser-local game data comes from pinned PokéAPI source files; GO data is separate and community maintained. No official artwork, cries or endorsement is claimed. This is a review build, not a commercial release.','Versioned main-series game data comes from pinned PokéAPI source files; GO data is separate and community maintained. No official artwork, cries or endorsement is claimed. This release does not run advertising or analytics.');
}
export function publicHeaders(headers){
 assert.match(headers,/X-Robots-Tag: noindex, nofollow/);
 return headers.replace(/^  X-Robots-Tag: noindex, nofollow\r?\n/m,'')+'\n/data/pokemon-*\n  Cache-Control: public, max-age=31536000, immutable\n  X-Robots-Tag: noindex, nofollow\n\n/data/provenance.json\n  Cache-Control: no-cache\n  X-Robots-Tag: noindex, nofollow\n';
}
export function publicSupportHtml(html,page,origin,email){
 const head='<link rel="canonical" href="'+origin+'/'+page+'/">';
 html=html.replace('</head>',head+'</head>');
 if(page==='contact'){
  const old='A dedicated private rights-notice email is not yet configured; this page is a preview contact entry, not a verified private legal notice channel or a designated DMCA agent.';
  assert.ok(html.includes(old));
  html=html.replace(old,'Send rights notices to <a href="mailto:'+email+'">'+email+'</a>. Include the affected URL, work, claimed rights, evidence and a return contact. Do not post private evidence publicly.');
 }
 if(page==='about')html=html.replace('Independent development preview of thirteen planned creature tools. The working brand is provisional. No endorsement or production release is claimed.','Independent reference website with thirteen creature tools. No affiliation or endorsement is claimed.');
 if(page==='credits')html=html.replace('independent preview','independent reference website').replace('Optional browser-local review uses','The versioned static catalog uses').replace('<h2>Pokémon GO data</h2>','<p><a href="/data/provenance.json">Versioned dataset provenance and SHA-256 checksums</a>. PokéAPI describes its source history, including Veekun and later community data, on its <a href="https://pokeapi.co/about">About page</a>. These notices identify sources; they do not grant third-party character or trademark rights.</p><h2>Pokémon GO data</h2>');
 if(page==='terms')html=html.replace('independent development preview','independent reference website').replace('Use of this preview','Use of this website').replace('The preview can change or be withdrawn. No commercial launch is represented.','The website can change or be withdrawn. This release runs no ads.');
 if(page==='privacy'){
  const start=html.indexOf('<h1>Privacy</h1>'),end=html.indexOf('<p><a href="https://github.com/garrison2025/pokemon">',start);
  assert.ok(start>=0&&end>start);
  html=html.slice(0,start)+'<h1>Privacy</h1><p>This website has no analytics, ads or accounts. The versioned main-series catalog loads from this website and is cached locally. Evolution conditions are requested from this website on demand. The optional GO calculator fetches two community data files from pogoapi.net when requested; that service receives network metadata. GO records are cached in session storage for up to 24 hours. Tool history, data-mode selection, the catalog and theme preferences are stored on your device. Use demo mode or clear site data to remove the local catalog, and use the tool controls to clear history and GO data. The hosting provider may process standard server logs. Rights notices can be sent to the contact address listed on the <a href="/contact/">Contact page</a>.</p>'+html.slice(end);
 }
 return html;
}
