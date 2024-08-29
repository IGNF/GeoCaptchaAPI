FROM node:iron AS builder

ARG API_ENDPOINT
ARG API_BASE_URL
ARG API_STATIC_ENDPOINT

WORKDIR /app

RUN mkdir /static

COPY package.json .

RUN npm install

COPY src/ui src/ui

RUN npm run ui-build

# RUN touch /static/index.html

FROM node:iron AS image

ENV API_PORT=${API_PORT:-3000}

# ENV S3_ENDPOINT=${S3_ENDPOINT}
# ENV S3_PORT=${S3_PORT}
# ENV S3_USESSL=${S3_USESSL}
# ENV S3_TILES_KEY_ID=${S3_TILES_KEY_ID}
# ENV S3_TILES_KEY_SECRET=${S3_TILES_KEY_SECRET}
# ENV S3_TILES_BUCKET=${S3_TILES_BUCKET}
# ENV S3_REGION=${S3_REGION}
# ENV MDB_DATABASE_SERVER=${MDB_DATABASE_SERVER}
# ENV MDB_DATABASE_PORT=${MDB_DATABASE_PORT}
# ENV MDB_DATABASE_NAME=${MDB_DATABASE_NAME}
# ENV MDB_DATABASE_USER=${MDB_DATABASE_USER}
# ENV MDB_DATABASE_PASSWORD=${MDB_DATABASE_PASSWORD}
# ENV MDB_CLUSTER_CONNECTION=${MDB_CLUSTER_CONNECTION}
# ENV LOG_LEVEL=${LOG_LEVEL}
# ENV API_ENDPOINT=${API_ENDPOINT}
# ENV API_BASE_URL=${API_BASE_URL}
# ENV API_STATIC_ENDPOINT=${API_STATIC_ENDPOINT}
# ENV TOKEN_LIFETIME=${TOKEN_LIFETIME}
# ENV JWT_SECRET_KEY=${JWT_SECRET_KEY}
# ENV NODE_ENV=${NODE_ENV}
# ENV REVERSE_PROXY=${REVERSE_PROXY}
# ENV REVERSE_PROXY_ADDR=${REVERSE_PROXY_ADDR}
# ENV HTTPS_PROXY=${HTTPS_PROXY}
# ENV HTTPS_PROXY_URL=${HTTPS_PROXY_URL}


RUN apt update && apt install -y gettext-base

RUN mkdir -p /home/node/app/node_modules && chown -R node:node /home/node/app

WORKDIR /home/node/app

COPY package.json ./
RUN npm install
COPY src src/
# /static must be writable
RUN mkdir /static  
COPY --from=builder  /app/static static/
RUN mv static/lib.js static/lib.js.tpl && mv static/captcha.js static/captcha.js.tpl
RUN chown -R node:node static
RUN npm ci --omit=dev

COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh
ENTRYPOINT /home/node/app/docker-entrypoint.sh 

USER node
EXPOSE ${API_PORT}
CMD ["npm", "run", "api-start"]
