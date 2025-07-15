import { ElFileBody, jmesPath } from '@gatling.io/core';
import { http, status } from '@gatling.io/http';

// Add authentication header if an access token exists in the session
// Reference: https://docs.gatling.io/reference/script/protocols/http/protocol/#header
export function withAuthenticationHeader(protocolBuilder) {
  return protocolBuilder.header('Authorization', (session) =>
    session.contains(ACCESS_TOKEN) ? session.get(ACCESS_TOKEN) : '',
  );
}

export const healthcheckRequest = http('Health check')
  .get('/health')
  .check(status().is(200))
  .check(jmesPath('health').is('OK'))
  .check(jmesPath('db').is('OK'))
  .check(jmesPath('objects').is('OK'));

export const challenge = http('Challenge')
  .get('/challenge')
  .check(status().is(200))
  .check(jmesPath('challengeId').exists())
  .check(jmesPath('challengeId').saveAs('key'));

export const kingpin = http('Kingpin')
  .get('/challenge')
  .queryParam('type', 'kingpin')
  .check(status().is(200))
  .check(jmesPath('challengeId').exists())
  .check(jmesPath('challengeId').saveAs('CHALLENGE_ID'));

export const kingpinImage = http('Kingpin Image')
  .get('/challenge/')
  .queryParam('type', 'kingpin')
  .check(status().is(200))
  .check(ElFileBody('kingpinImage', 'image/webp'));

export const quiz = http('QuizChallenge')
  .get('/challenge')
  .queryParam('type', 'quiz')
  .check(status().is(200))
  .check(jmesPath('challengeId').exists());

export const quizQuestion = http('QuizQuestion')
  .get('/challenge/:id')
  .check(status().is(200))
  .check(jmesPath('question').exists())
  .check(jmesPath('question').saveAs('question'));
