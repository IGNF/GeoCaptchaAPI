import { jmesPath } from '@gatling.io/core';
import { http, status, header } from '@gatling.io/http';
import { challengeValue } from './config.js';

/********************
  Health check endpoint
**********************/
export const healthcheckRequest = http('Health check')
  .get('/health')
  .check(status().is(200))
  .check(jmesPath('health').is('OK'))
  .check(jmesPath('db').is('OK'))
  .check(jmesPath('objects').is('OK'));

/********************
  Kingpin endpoint
**********************/

export const challengeKingpinRequest = http('new Kingpin challenge')
  .get('/challenge')
  .queryParam('type', 'kingpin')
  .header('referer', '#{referer(0)}')
  .check(status().is(200))
  .check(jmesPath('challengeId').exists())
  .check(jmesPath('challengeId').saveAs('CHALLENGE_ID'));

export const challengeKingpinImageRequest = http('Kingpin Image')
  .get('/challenge/#{CHALLENGE_ID}')
  .header('referer', '#{referer(0)}')
  .check(status().is(200))
  .check(header('Content-Type').is('image/webp'));

export const challengeKingpinAttemptRequest = http('Kingpin Attempt')
  .get('/challenge/#{CHALLENGE_ID}/attempt')
  .header('referer', '#{referer(0)}')
  .queryParam('value', challengeValue)
  .check(status().is(200))
  .check(jmesPath('msg').is('not human'));

export const challengeKingpinValidationRequest = http('Kingpin Validation')
  .get('/challenge/#{CHALLENGE_ID}/validation')
  .header('referer', '#{referer(0)}')
  .header('x-app-id', '#{appId}')
  .header('x-api-key', '#{apiKey}')
  .check(status().is(200))
  .check(jmesPath('msg.type').is('kingpin'))
  .check(jmesPath('msg.attempts').ofInt().is(1));

/********************
  Quiz endpoint
**********************/

export const challengeQuizRequest = http('new Quiz challenge')
  .get('/challenge')
  .queryParam('type', 'quiz')
  .header('referer', '#{referer}')
  .check(status().is(200))
  .check(jmesPath('challengeId').exists())
  .check(jmesPath('challengeId').saveAs('CHALLENGE_ID'));

export const challengeQuizQuestionRequest = http('Quiz question')
  .get('/challenge/#{CHALLENGE_ID}')
  .header('referer', '#{referer}')
  .check(status().is(200))
  .check(jmesPath('question').exists());

export const challengeQuizAttemptRequest = http('Quiz Attempt')
  .get('/challenge/#{CHALLENGE_ID}/attempt')
  .header('referer', '#{referer}')
  .queryParam('value', challengeValue)
  .check(status().is(200))
  .check(jmesPath('msg').is('not human'));

export const challengeQuizValidationRequest = http('Quiz Validation')
  .get('/challenge/#{CHALLENGE_ID}/validation')
  .header('referer', '#{referer}')
  .header('x-app-id', '#{appId}')
  .header('x-api-key', '#{apiKey}')
  .check(status().is(200))
  .check(jmesPath('msg.type').is('quiz'))
  .check(jmesPath('msg.attempts').ofInt().is(1));
