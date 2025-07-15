import { group, jsonFile, feed, exec, pause } from '@gatling.io/core';
import { appsFeederFile } from './config.js';
import { CART_ITEMS, PRODUCTS } from '../utils/keys';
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
export const appsFeeder = jsonFile(appsFeederFile).circular();

export const healthcheck = group('healthcheck').on(healthcheckRequest);

export const kingpin = group('kingpin').on(
  feed(appsFeeder),
  challengeKingpinRequest,
  challengeKingpinImageRequest,
  pause(5, 25),
  challengeKingpinAttemptRequest,
  pause(60, 240),
  challengeKingpinValidationRequest,
);

export const quiz = group('quiz').on(
  feed(appsFeeder),
  challengeQuizRequest,
  challengeQuizQuestionRequest,
  pause(5, 25),
  challengeQuizAttemptRequest,
  pause(60, 240),
  challengeQuizValidationRequest,
);

// Define authentication process
export const authenticate = group('authenticate').on(
  loginPage,
  feed(usersFeeder),
  pause(minPauseSec, maxPauseSec),
  login,
);

// Define home page actions for authenticated users
export const homeAuthenticated = group('homeAuthenticated').on(
  homePage,
  products,
  pause(minPauseSec, maxPauseSec),
  feed(productsFeeder),
  search,
);

// Define adding a product to the cart
export const addToCart = group('addToCart').on(
  exec((session) => {
    try {
      const products = JSON.parse(session.get(PRODUCTS));
      const myFirstProduct = products[0];

      const cartItems = [myFirstProduct];
      const cartItemsJsonString = JSON.stringify(cartItems);

      return session.set(CART_ITEMS, cartItemsJsonString);
    }
    catch (error) {
      console.error('An error occurred:', error);
      return session.set(CART_ITEMS, JSON.stringify([]));
    }
  }),
  cart,
);

// Define checkout process
export const buy = group('buy').on(checkOut);
