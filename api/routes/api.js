var express = require('express');
var router = express.Router();

/* GET users listing. */
router.get('/', function(req, res, next) {
  res.send('This is notre API');
});


/*router.get('/doc', function(req, res, next) {
  res.send(path.join(pathToSwaggerUi, 'index.html'));
});
*/

module.exports = router;
