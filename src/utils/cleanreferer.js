import onelogs from './onelogs.js';

function cleanReferer(referer) {
  onelogs.msg('info', { function: 'referer / cleanReferer' });

  onelogs.msg('debug', { msg: `type of referer : ${typeof referer}, value : ${referer}` });
  // Si l'URL ne commence pas par "http://" ou "https://", on y ajoute "http://"
  if (referer) {
    if (!/^https?:\/\//i.test(referer)) {
      referer = 'http://' + referer;
    }
  }
  else {
    return '';
  }

  // Expression régulière pour extraire le FQDN et le port (si présent)
  const regex = /^(?:https?:\/\/)+(?:[^@]+@)?([a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*)(?::(\d+))?(?:[/%#?]+[^ ]*)?$/i;

  const match = referer.match(regex);

  onelogs.msg('debug', { msg: `${match}` });

  if (match) {
    const fqdn = match[1]; // Le FQDN
    const port = match[2]; // Le port (si présent)

    onelogs.msg('debug', { msg: `referer return : ${fqdn} : ${port}` });

    return fqdn + '' + (port ? ':' + port : '');
  }
  else {
    return '';
  }
}

export default cleanReferer;
