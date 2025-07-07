import { Given, When, Then } from '@cucumber/cucumber';
import fetch from 'node-fetch';
import assert from 'assert';

let response;
let apiUrl = '';
let validChallengeId = '';

Given("que l'API est disponible à l'URL {string}", function (url) {
  apiUrl = url;
});

Given("qu’un {string} valide est généré", async function (challengeIdType) {
  const res = await fetch(`${apiUrl}?type=kingpin`);
  const data = await res.json();
  validChallengeId = data.challengeId;
  assert.ok(validChallengeId, 'Challenge ID non généré');
});

When("je fais une requête GET sur {string}", async function (endpoint) {
  const url = endpoint.replace('<challengeId>', validChallengeId);
  response = await fetch(`${apiUrl}${url}`);
});

When("je fournis le paramètre {string} avec la valeur {string}", async function (param, value) {
  const url = new URL(apiUrl);
  url.searchParams.append(param, value);
  response = await fetch(url.toString());
});

Then("la réponse doit avoir un statut {int}", function (statusCode) {
  assert.strictEqual(response.status, statusCode);
});

Then("la réponse doit contenir un {string}", async function (key) {
  const data = await response.json();
  assert.ok(data[key], `La réponse ne contient pas ${key}`);
});

Then("la réponse doit contenir le message {string}", async function (message) {
  const data = await response.json();
  assert.strictEqual(data.msg, message);
});