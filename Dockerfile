FROM node:iron AS builder

WORKDIR /app
RUN mkdir /static
COPY package.json .
RUN npm install
COPY src/ui src/ui
RUN npm run ui-build
RUN touch /static/index.html

FROM node:iron AS image

ENV API_PORT=${API_PORT:-3000}

# Ces 3 variables d'environnement sont nécessaires au run, mais pas au build
# ENV API_ENDPOINT=${API_ENDPOINT}
# ENV API_BASE_URL=${API_BASE_URL}
# ENV API_STATIC_ENDPOINT=${API_STATIC_ENDPOINT}

RUN apt update && apt install -y gettext-base
RUN mkdir -p /home/node/app/node_modules && chown -R node:node /home/node/app
WORKDIR /home/node/app
COPY package.json ./
RUN npm install
COPY src src/

COPY --from=builder  /app/static static-tpl/
RUN mv static-tpl/lib.js static-tpl/lib.js.tpl && mv static-tpl/captcha.js static-tpl/captcha.js.tpl && chown -R node:node static*
RUN npm ci --omit=dev
COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

USER node
EXPOSE ${API_PORT}
ENTRYPOINT ["/home/node/app/docker-entrypoint.sh"]
CMD ["npm", "run", "api-start"]
