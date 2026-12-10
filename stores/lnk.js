// Nova — raccourcis « protocole » (zaap://, googleplaygames://) : Electron rend un target vide,
// on lit l'URL directement dans les octets UTF-16LE du .lnk.
const URL_RE = /[a-z][\w.+-]*:\/\/[^\s"\0]+/i;

function lnkUrl(buf) {
  if (!buf || !buf.length) return null;
  // Deux décodages : aligné et décalé d'un octet, selon où tombe l'URL dans le fichier
  for (const start of [0, 1]) {
    const slice = buf.subarray(start, start + ((buf.length - start) & ~1));
    const m = slice.toString('utf16le').match(URL_RE);
    if (m) return m[0];
  }
  return null;
}

module.exports = { lnkUrl };
