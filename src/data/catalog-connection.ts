// Connect only after a hosted cold load or an explicit real-data request.
// Do not contact GitHub when a cached catalog or an independent tool is enough.
export function preconnectCatalogSource(){
 if(typeof document==='undefined'||document.querySelector('link[data-catalog-connection]'))return;
 const link=document.createElement('link');
 link.rel='preconnect';link.href='https://raw.githubusercontent.com';link.crossOrigin='anonymous';link.dataset.catalogConnection='true';
 document.head.append(link);
}
