//const Context = require('openapi-backend');
//const {parse, stringify, toJSON, fromJSON} = require('flatted');

async function initChallenge(c, req, res) {
  //const id = c.request.params.id;
  const id = c.operation.operationId;
  //const pet = await pets.getPetById(id);
  return res.status(200).json({ operation: id });
}

module.exports = { initChallenge };
