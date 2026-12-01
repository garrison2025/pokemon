import {siteBrand} from '../src/config/site-brand.mjs';
import assert from 'node:assert/strict';
export function publicToolHtml(html,route){
 assert.match(html,/<meta name="robots" content="noindex,nofollow"\s*\/?\s*>/);
 assert.match(html,/<meta name="atlas-static-catalog"/);
 assert.match(html,/<meta name="atlas-static-evolution"/);
 assert.doesNotMatch(html,/<link[^>]+rel="canonical"/);
 const tags='<link rel="canonical" href="'+route.canonical+'"><meta property="og:url" content="'+route.canonical+'"><meta name="atlas-release-profile" content="public">';
 return html.replaceAll('The hosted preview defaults to pictures when the real catalog is loaded. In builds without reference images, use text clues or select local media you have permission to use.','Text clues are the default unless you select an available picture or silhouette mode. Use reviewed site media or select local files you have permission to use.').replaceAll('The hosted preview uses pinned PokéAPI artwork references; other builds can use reviewed site media or files you select locally.','Use reviewed site media when supplied or files you select locally.').replaceAll('Real game records load automatically on the hosted preview; you can also choose demo mode. No account needed.','The versioned real catalog loads automatically from this site; you can also choose demo mode. No account needed.').replace(/opt-in game data/gi,'versioned game data').replaceAll('with opt-in game data.','with versioned game data.').replaceAll('On the first visit, choose Load real Pokémon data for the current catalog of default species and alternate varieties, or explicitly try the 12 fictional demo creatures.','On the first visit, the current catalog of default species and alternate varieties load automatically. Choose demo mode to try 12 fictional creatures.').replaceAll('Load game data, choose a generation or type,','After the game catalog loads, choose a generation or type,').replaceAll('Load game data for real Pokémon.','The game catalog loads automatically.').replaceAll('Load game data for real species;','After the game catalog loads,').replaceAll('Enter base stat manually or load game data and choose a variety and stat.','Enter a base stat manually or choose a variety and stat from the loaded catalog.').replaceAll('Load game data for real species and alternate varieties, or use demo mode.','Use the automatically loaded catalog of species and alternate varieties, or choose demo mode.').replaceAll('Load game data if you want real species, or continue in demo mode.','Use the automatically loaded catalog or choose demo mode.').replace(/<meta name="robots" content="noindex,nofollow"\s*\/?\s*>/,'<meta name="robots" content="'+(route.indexReady?'index,follow':'noindex,follow')+'">').replace('</head>',tags+'</head>').replace('<strong>Preview</strong> · Fictional species data where required; no official artwork.','<strong>Independent reference tool</strong> · Loading versioned game data; no official artwork.').replace('On critterslate.com and the legacy Pages domain the game catalog loads automatically on first visit unless demo mode is selected. Other preview builds download only when you choose Load game data. The pinned set of PokéAPI source CSV files comes from GitHub; your browser normalizes game data locally and caches it on this device. GitHub receives the download requests. Loading evolution conditions makes eight further source requests on demand for the current page session. No official art, sounds or descriptions are supplied. This is a local review mode, not a commercial rights approval.','Versioned PokéAPI data loads from this website and is cached on your device. Evolution conditions, egg moves and selected form learnsets are loaded from this website on demand. The optional GO data source is external. No official artwork, sounds or descriptions are included.').replace('The main and legacy domains automatically load game data from pinned PokéAPI source files; GO data is separate and community maintained. Original stat visualizations are used without external character artwork. No official endorsement or commercial rights are claimed. This is a review build, not a commercial release.','Versioned main-series game data comes from pinned PokéAPI source files; GO data is separate and community maintained. No official artwork, cries or endorsement is claimed. This release does not run advertising or analytics.');
}
export function publicHeaders(headers){
 assert.match(headers,/X-Robots-Tag: noindex, nofollow/);
 return headers.replace(' https://raw.githubusercontent.com/PokeAPI/sprites/','').replace(/^  X-Robots-Tag: noindex, nofollow\r?\n/m,'')+'\n/data/pokemon-*\n  Cache-Control: public, max-age=31536000, immutable\n  X-Robots-Tag: noindex, nofollow\n\n/data/provenance.json\n  Cache-Control: no-cache\n  X-Robots-Tag: noindex, nofollow\n';
}
export function publicSupportHtml(html,page,origin,email){
 const head='<link rel="canonical" href="'+origin+'/'+page+'/">';
 html=html.replace('</head>',head+'</head>');
 if(page==='contact'){
  const old=/<p id="rights-contact">[\s\S]*?<\/p>/;
  assert.match(html,old);
  html=html.replace(old,()=>'<p id="rights-contact">Send rights notices to <a href="mailto:'+email+'">'+email+'</a>. Include the affected URL, work, claimed rights, evidence and a return contact. Do not post private evidence publicly.</p>');
 }
 if(page==='about')html=html.replace('Independent development preview of thirteen Pokémon reference and play tools. '+siteBrand.name+' is an independent brand. No endorsement or production release is claimed.','Independent reference website with thirteen creature tools. No affiliation or endorsement is claimed.');
 if(page==='credits')html=html.replace(/<p>The existing hosted preview directly displays reference images[\s\S]*?<\/p>/,'').replace('independent preview','independent reference website').replace('The hosted preview defaults to picture clues from external references when real data is loaded; other builds use text clues unless suitable images are available.','Text clues are the default unless suitable site or local images are available.').replace('No official Pokémon artwork, silhouettes, cries, logos or Pokédex descriptions are bundled with the site.','No official Pokémon artwork, silhouettes, cries, logos or Pokédex descriptions are included.').replace('No official media pack is supplied or hosted by the preview.','No official media pack is supplied or hosted.').replace('Species-dependent tools automatically prepare a browser-local catalog from pinned PokéAPI source files; other tools can request it when needed:','The versioned static catalog is served from this website, using pinned PokéAPI source files:').replace('the hosted reference site uses a separately pinned PokéAPI/api-data species record','the static build uses the versioned same-origin egg move index').replace('<h2>Pokémon GO data</h2>','<p><a href="/data/provenance.json">Versioned dataset provenance and SHA-256 checksums</a>. PokéAPI describes its source history, including Veekun and later community data, on its <a href="https://pokeapi.co/about">About page</a>. These notices identify sources; they do not grant third-party character or trademark rights.</p><h2>Pokémon GO data</h2>');
 if(page==='terms')html=html.replace('independent development preview','independent reference website').replace('Use of this preview','Use of this website').replace('The current hosted site does not serve ads.','This release runs no ads.');
 if(page==='privacy'){
  // Preserve the substantive privacy sections; change only profile-specific data paths.
  const replaceParagraph=(id,text)=>{
   const marker=new RegExp('<p id="'+id+'">[\\s\\S]*?</p>');
   assert.equal([...html.matchAll(new RegExp(marker.source,'g'))].length,1,'Missing or duplicate privacy profile section: '+id);
   html=html.replace(marker,()=>'<p id="'+id+'">'+text+'</p>');
  };
  html=html.replace('Our application does not include advertising or analytics SDKs, and no advertising is enabled.','This website has no analytics, ads or accounts.').replace('Optional local character media stays in the browser and is never uploaded.','Optional local media files are never uploaded.');
  replaceParagraph('catalog-network-policy','The versioned main-series catalog loads from this website and is cached locally on your device. Demo mode remains available. No external main-series source requests are needed.');
  replaceParagraph('extension-network-policy','Evolution conditions, egg moves and selected form learnsets are requested from this website on demand. The optional GO calculator fetches two community data files from <a href="https://pogoapi.net/">PoGoAPI</a> when requested; that service receives network metadata. GO records are cached in tab session storage for up to 24 hours. Manual calculations remain available.');
 }

 return html;
}

/** Generate domain-dependent structured data only in an approved production assembly. */
export function publicSeoGraph(html,route){
 const canonical=new URL(route.canonical),home=canonical.origin+'/',script=/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i;
 const old=html.match(script);assert.ok(old,'WebApplication structured data missing');
 const app=JSON.parse(old[1]);assert.equal(app['@type'],'WebApplication');assert.ok(app.name&&app.description);
 const website={'@type':'WebSite','@id':home+'#website',url:home,name:siteBrand.name,inLanguage:'en'};
 const application={...app,'@id':canonical.href+'#application',url:canonical.href};delete application['@context'];
 const page={'@type':'WebPage','@id':canonical.href+'#webpage',url:canonical.href,name:app.name,description:app.description,inLanguage:'en',isPartOf:{'@id':website['@id']},mainEntity:{'@id':application['@id']}};
 const reviewed=html.match(/Guide reviewed <time datetime="(\d{4}-\d{2}-\d{2})">/);if(reviewed)page.dateModified=reviewed[1];
 const graph=[website,page,application];
 if(canonical.pathname!=='/'){
  const crumb={'@type':'BreadcrumbList','@id':canonical.href+'#breadcrumb',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:home},{'@type':'ListItem',position:2,name:app.name,item:canonical.href}]};page.breadcrumb={'@id':crumb['@id']};graph.push(crumb);
  const esc=v=>v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const heading='<h2 id="guide-heading">';assert.ok(html.includes(heading),'Guide heading missing');
  html=html.replace(heading,()=>'<nav aria-label="Breadcrumb" class="fine"><a href="/">Home</a> / <span aria-current="page">'+esc(app.name)+'</span></nav>'+heading);
 }
 return html.replace(script,()=>'<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')+'</script>');
}
