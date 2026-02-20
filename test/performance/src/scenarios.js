import { scenario, group, randomSwitch, percent } from '@gatling.io/core';
import { healthcheckGroup, kingpinGroup, quizGroup } from './groups.js';

export const scnAPILoad = scenario('charge API')
  .exitBlockOnFail()
  .on(
    randomSwitch().on(
      percent(1).then(group('healthcheck').on(healthcheckGroup)),
      percent(89).then(group('kingpin').on(kingpinGroup)),
      percent(10).then(group('quiz').on(quizGroup)),
    ),
  )
  .exitHereIfFailed();

export const scnHealthcheck = scenario('test healthcheck API')
  .exec(group('healthcheck').on(healthcheckGroup))
  .exitHereIfFailed();

export const scnKingpin = scenario('test challenge Kingpin').exec(group('kingpin').on(kingpinGroup)).exitHereIfFailed();

export const scnQuiz = scenario('test challenge Quiz').exec(group('quiz').on(quizGroup)).exitHereIfFailed();

export const scnLongRoad = scenario("test au fil de l'eau")
  .exitBlockOnFail()
  .on(
    randomSwitch().on(
      percent(99).then(group('healthcheck').on(healthcheckGroup)),
      percent(1).then(group('kingpin').on(kingpinGroup)),
    ),
  )
  .exitHereIfFailed();
