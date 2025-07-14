import { simulation, constantUsersPerSec, global, scenario, getParameter } from '@gatling.io/core';
import { http } from '@gatling.io/http';

export default simulation((setUp) => {
  // Define HTTP configuration
  // Reference: https://docs.gatling.io/reference/script/protocols/http/protocol/
  const httpHealth = http
    .baseUrl('https://geocaptcha.ign.fr/api/v1')
    .acceptHeader('application/json')
    .userAgentHeader(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
    );

  // Define scenario
  // Reference: https://docs.gatling.io/reference/script/core/scenario/
  const scn = scenario('Scenario').exec(http('Healthcheck').get('/health'));

  // Define assertions
  // Reference: https://docs.gatling.io/reference/script/core/assertions/
  //const assertion = global().failedRequests().count().lt(1.0);

  // Define injection profile and execute the test
  // Reference: https://docs.gatling.io/reference/script/core/injection/
  setUp(scn.injectOpen(constantUsersPerSec(2).during(60)))
    //.assertions(assertion)
    .protocols(httpHealth);
});
