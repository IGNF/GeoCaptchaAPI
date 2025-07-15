import { group, jsonFile, feed, pause } from '@gatling.io/core';
import { clientAppsFeederFile } from './config.js';
import {
  healthcheckRequest,
  challengeKingpinRequest,
  challengeKingpinImageRequest,
  challengeKingpinAttemptRequest,
  challengeKingpinValidationRequest,
  challengeQuizRequest,
  challengeQuizQuestionRequest,
  challengeQuizAttemptRequest,
  challengeQuizValidationRequest,
} from './endpoints.js';

// Define a feeder for user data
// Reference: https://docs.gatling.io/reference/script/core/feeder/
export const appsFeeder = jsonFile(clientAppsFeederFile).circular();

export const healthcheckGroup = group('healthcheck').on(healthcheckRequest);

export const kingpinGroup = group('kingpin').on(
  feed(appsFeeder),
  challengeKingpinRequest,
  challengeKingpinImageRequest,
  pause(5, 25),
  challengeKingpinAttemptRequest,
  pause(60, 240),
  challengeKingpinValidationRequest,
);

export const quizGroup = group('quiz').on(
  feed(appsFeeder),
  challengeQuizRequest,
  challengeQuizQuestionRequest,
  pause(5, 25),
  challengeQuizAttemptRequest,
  pause(60, 240),
  challengeQuizValidationRequest,
);
