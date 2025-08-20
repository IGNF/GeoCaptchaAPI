import { Buffer } from 'buffer';
import console from 'node:console';
import process from 'process';

// Récupère l'argument depuis la ligne de commande
const angle = parseFloat(process.argv[2]);

// Vérifie que l'argument est bien un nombre
if (isNaN(angle)) {
  console.error('Erreur : veuillez fournir un angle valide (ex: node encodeJson.js 32)');
  process.exit(1);
}

// Crée l'objet JSON avec l'angle passé
const obj = { angle, h: '' };

const jsonString = JSON.stringify(obj);
const base64Encoded = Buffer.from(jsonString).toString('base64');
console.log('JSON :', jsonString);
console.log('Base64 :', base64Encoded);
