const { randomBytes } = await import('node:crypto');

randomBytes(64, (err, buf) => {
  if (err) throw err;
  console.log(`${buf.toString('hex')}`);
});