
Latest LTS Version: 16.14.2 (includes npm 8.5.0)

wget https://nodejs.org/dist/v16.14.2/node-v16.14.2-linux-x64.tar.xz


dans ~/.profile :
```
# Nodejs
VERSION=v16.14.2
DISTRO=linux-x64
export PATH=/home/david/logiciels/node-$VERSION-$DISTRO/bin:$PATH
```

$ cd ~david/sources/geocaptcha

$ npm init

$ npm install express

$ npm install geoportal-access-lib

$ npx express-generator

$ npx express-generator --git src
``̀
  warning: the default view engine will not be jade in future releases
  warning: use `--view=jade' or `--help' for additional options


   create : src/
   create : src/public/
   create : src/public/javascripts/
   create : src/public/images/
   create : src/public/stylesheets/
   create : src/public/stylesheets/style.css
   create : src/routes/
   create : src/routes/index.js
   create : src/routes/users.js
   create : src/views/
   create : src/views/error.jade
   create : src/views/index.jade
   create : src/views/layout.jade
   create : src/.gitignore
   create : src/app.js
   create : src/package.json
   create : src/bin/
   create : src/bin/www

   change directory:
     $ cd src

   install dependencies:
     $ npm install

   run the app:
     $ DEBUG=src:* npm start
```





