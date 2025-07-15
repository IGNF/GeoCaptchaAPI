import {
  simulation,
  scenario,
  group,
  randomSwitch,
  percent,
  global,
  atOnceUsers,
  constantUsersPerSec,
  incrementUsersPerSec,
  rampUsersPerSec,
  stressPeakUsers,
} from '@gatling.io/core';
import { http } from '@gatling.io/http';
import { healthcheckGroup, kingpinGroup, quizGroup } from './groups.js';
import { baseUrl, testType, duration, ramp_duration, vu } from './config.js';

export default simulation((setUp) => {
  // Define HTTP protocol configuration with authentication header
  // Reference: https://docs.gatling.io/reference/script/protocols/http/protocol/
  const httpProtocol = http
    .baseUrl(baseUrl)
    .acceptHeader('application/json')
    .userAgentHeader(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
    );

  // Define scenario 1 with a random traffic distribution
  // Reference: https://docs.gatling.io/reference/script/core/scenario/#randomswitch
  const scn1 = scenario('Répartion charge API')
    .exitBlockOnFail()
    .on(
      randomSwitch().on(
        percent(1).then(group('healthcheck').on(healthcheckGroup)),
        percent(80).then(group('kingpin').on(kingpinGroup)),
        percent(19).then(group('quiz').on(quizGroup)),
      ),
    )
    .exitHereIfFailed();

  const scnTemp = scenario('test healthcheck API').exec(group('healthcheck').on(healthcheckGroup)).exitHereIfFailed();

  // Define different load injection profiles
  // Reference: https://docs.gatling.io/reference/script/core/injection/
  const injectionProfile = (scn) => {
    switch (testType) {
      case 'capacity':
        return scn.injectOpen(
          incrementUsersPerSec(vu)
            .times(4)
            .eachLevelLasting({ amount: duration, unit: 'minutes' })
            .separatedByRampsLasting(4)
            .startingFrom(10),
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
  const assertions = [global().responseTime().percentile(90.0).lt(500), global().failedRequests().percent().lt(5.0)];

  const getAssertions = () => {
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
  };

  // Set up the simulation with scenarios, load profiles, and assertions
  setUp(injectionProfile(scn1))
    .assertions(...getAssertions())
    .protocols(httpProtocol);

  //setUp(
  //  scnTemp
  //    .injectOpen(incrementUsersPerSec(5.0).times(5).eachLevelLasting(10).separatedByRampsLasting(10).startingFrom(10))
  //    .protocols(httpProtocol),
  //);
});
