import { ElFileBody, jmesPath } from '@gatling.io/core';
import { http, status } from '@gatling.io/http';
import { challengeValue } from './config.js';

export const healthcheckRequest = http('Health check')
  .get('/health')
  .check(status().is(200))
  .check(jmesPath('health').is('OK'))
  .check(jmesPath('db').is('OK'))
  .check(jmesPath('objects').is('OK'));

export const challengeKingpinRequest = http('new Kingpin challenge')
  .get('/challenge')
  .queryParam('type', 'kingpin')
  .header('Referer', '#{Referer}')
  .check(status().is(200))
  .check(jmesPath('challengeId').exists())
  .check(jmesPath('challengeId').saveAs('CHALLENGE_ID'));

export const challengeKingpinImageRequest = http('Kingpin Image')
  .get('/challenge/#{CHALLENGE_ID}')
  .header('Referer', '#{Referer}')
  .check(status().is(200));
//.check(ElFileBody('kingpinImage', 'image/webp'));

export const challengeKingpinAttemptRequest = http('Kingpin Attempt')
  .get('/challenge/#{CHALLENGE_ID}/attempt')
  .header('Referer', '#{Referer}')
  .queryParam('value', challengeValue)
  .check(status().is(200))
  .check(jmesPath('msg').is('first attempt'));

export const challengeKingpinValidationRequest = http('Kingpin Validation')
  .get('/challenge/#{CHALLENGE_ID}/validation')
  .header('Referer', '#{Referer}')
  .header('x-app-id', '#{appId}')
  .header('x-api-key', '#{apiKey}')
  .check(status().is(200))
  .check(jmesPath('captcha').is('kingpin'));

export const challengeQuizRequest = http('new Quiz challenge')
  .get('/challenge')
  .queryParam('type', 'quiz')
  .header('Referer', '#{Referer}')
  .check(status().is(200))
  .check(jmesPath('challengeId').exists())
  .check(jmesPath('challengeId').saveAs('CHALLENGE_ID'));

export const challengeQuizQuestionRequest = http('Quiz question')
  .get('/challenge/#{CHALLENGE_ID}')
  .header('Referer', '#{Referer}')
  .check(status().is(200))
  .check(jmesPath('question').exists());

export const challengeQuizAttemptRequest = http('Quiz Attempt')
  .get('/challenge/#{CHALLENGE_ID}/attempt')
  .header('Referer', '#{Referer}')
  .queryParam('value', challengeValue)
  .check(status().is(200))
  .check(jmesPath('msg').is('first attempt'));

export const challengeQuizValidationRequest = http('Quiz Validation')
  .get('/challenge/#{CHALLENGE_ID}/validation')
  .header('Referer', '#{Referer}')
  .header('x-app-id', '#{appId}')
  .header('x-api-key', '#{apiKey}')
  .check(status().is(200))
  .check(jmesPath('captcha').is('quiz'));
