import {
  simulation,
  atOnceUsers,
  constantUsersPerSec,
  incrementUsersPerSec,
  rampUsersPerSec,
  stressPeakUsers,
} from '@gatling.io/core';
import { http } from '@gatling.io/http';
import { baseUrl, testType, duration, ramp_duration, vu, scenarioUsed, vu0, nbRamps } from './config.js';
import { scnAPILoad, scnHealthcheck, scnKingpin, scnQuiz, scnLongRoad } from './scenarios.js';

export default simulation((setUp) => {
  // Define HTTP protocol configuration with authentication header
  // Reference: https://docs.gatling.io/reference/script/protocols/http/protocol/
  const httpProtocol = http
    .baseUrl(baseUrl)
    .acceptHeader('application/json')
    .userAgentHeader(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) ' +
        'Chrome/134.0.0.0 Safari/537.36',
    );

  // Define different load injection profiles
  // Reference: https://docs.gatling.io/reference/script/core/injection/
  const injectionProfile = (scn) => {
    switch (testType) {
      case 'capacity':
        // generate an open workload injection profile
        // with nbRamps levels beginning from vu0 to vu0 + vu * nbRamps arriving users per second
        // each level lasting duration minutes
        // separated by linear ramps lasting 60 seconds
        return scn.injectOpen(
          incrementUsersPerSec(vu)
            .times(nbRamps)
            .eachLevelLasting({ amount: duration, unit: 'minutes' })
            .separatedByRampsLasting(60)
            .startingFrom(vu0),
        );
      case 'soak':
        return scn.injectOpen(constantUsersPerSec(vu).during({ amount: duration, unit: 'minutes' }));
      case 'stress':
        return scn.injectOpen(stressPeakUsers(vu).during({ amount: duration, unit: 'minutes' }));
      case 'breakpoint':
        return scn.injectOpen(rampUsersPerSec(0).to(vu).during({ amount: duration, unit: 'minutes' }));
      case 'ramp-hold':
        return scn.injectOpen(
          rampUsersPerSec(0).to(vu).during({ amount: ramp_duration, unit: 'minutes' }),
          constantUsersPerSec(vu).during({ amount: duration, unit: 'minutes' }),
        );
      case 'smoke':
        return scn.injectOpen(atOnceUsers(1));
      default:
        return scn.injectOpen(atOnceUsers(vu));
    }
  };

  // Define assertions for different test types
  // Reference: https://docs.gatling.io/reference/script/core/assertions/
  //const assertions = [global().responseTime().percentile(90.0).lt(500), global().failedRequests().percent().lt(5.0)];

  /*const getAssertions = () => {
    switch (testType) {
      case 'capacity':
      case 'soak':
      case 'stress':
      case 'breakpoint':
      case 'ramp-hold':
        return assertions;
      case 'smoke':
        return [global().failedRequests().count().lt(1.0)];
      default:
        return assertions;
    }
  };*/

  let scn = undefined;
  switch (scenarioUsed) {
    case 'scnAPILoad':
      scn = scnAPILoad;
      break;
    case 'scnHealthcheck':
      scn = scnHealthcheck;
      break;
    case 'scnKingpin':
      scn = scnKingpin;
      break;
    case 'scnQuiz':
      scn = scnQuiz;
      break;
    case 'scnLongRoad':
      scn = scnLongRoad;
      break;
    default:
      throw new Error(`Unknown scenario: ${scenarioUsed}`);
  }

  // Set up the simulation with scenarios, load profiles, and assertions
  setUp(injectionProfile(scn))
    //.assertions(...getAssertions())
    .protocols(httpProtocol);
});
