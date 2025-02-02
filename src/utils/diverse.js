import onelogs from './onelogs.js';

// shift sha256 (64car)
// n : 0..3
function rot(hash, n) {
  onelogs.msg('debug', 'diverse / rot');
  const r = 4 % n;
  let nhash = '';

  for (let i = 0; i < r; i += 1) {
    nhash = `${hash.substring(48, 64)}${hash.substring(0, 48)}`;
  }

  return nhash;
}

function shuffle(arr) {
  onelogs.msg('debug', 'diverse / shuffle');
  const arrOut = arr;
  for (let i = arrOut.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arrOut[i], arrOut[j]] = [arrOut[j], arrOut[i]];
  }

  return arrOut;
}

function tilePath(locations, tileIndex, tileRotation) {
  onelogs.msg('debug', 'diverse / tilePath');
  let url = locations.name;
  url += `-${tileIndex.toString().padStart(2, '0')}`;
  url += `-${tileRotation.toString().padStart(2, '0')}`;
  url += '.png';

  return url;
}

function cleanReferer(referer) {
  if (typeof referer == 'string') {
    //const regex = /^(?:https?:\/\/)?([^\/:]+(?:\:\d+)?)/;
    const regex = /^(?:https?:\/\/)?([^/:]+(?::\d+)?)/;
    const match = referer.match(regex);
    //onelogs.msg('debug', `referer: ${referer}, match: ${match}`);
    return match ? match[1] : referer; // Retourne l'hôte avec éventuellement le port
  }
  return '';
}

export default { rot, shuffle, tilePath, cleanReferer };
