FROM node:lts-alpine AS builder

WORKDIR /app
RUN mkdir /static
COPY package.json package-lock.json .
RUN npm ci --ignore-scripts
COPY src/ui src/ui
RUN npm run ui-build
COPY src/spec src/spec
RUN npm run api-doc

FROM node:lts-alpine AS image

RUN apk add envsubst 
RUN mkdir -p /home/node/app/node_modules && chown -R node:node /home/node/app
WORKDIR /home/node/app
COPY package.json package-lock.json ./
COPY src src/
COPY --from=builder  /app/static static-tpl/
RUN mv static-tpl/lib.js static-tpl/lib.js.tpl && mv static-tpl/captcha.js static-tpl/captcha.js.tpl && mv static-tpl/captcha-polyfill.js static-tpl/captcha-polyfill.js.tpl && mv static-tpl/captcha-dsfr.js static-tpl/captcha-dsfr.js.tpl && mv static-tpl/captcha-dsfr-polyfill.js static-tpl/captcha-dsfr-polyfill.js.tpl && chown -R node:node static*
COPY --from=builder  /app/api-doc api-doc
RUN npm ci --omit=dev --ignore-scripts

COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

USER node
ENTRYPOINT ["/home/node/app/docker-entrypoint.sh"]
CMD ["npm", "run", "api-start"]
