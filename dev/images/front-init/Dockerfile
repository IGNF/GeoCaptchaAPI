FROM nginx:1.25-alpine

ENV API_ENDPOINT: ${API_ENDPOINT}

COPY src/public /usr/share/nginx/html
COPY dev/images/front-init/clean_env.sh /usr/bin/clean_env.sh
RUN chmod +x /usr/bin/clean_env.sh
RUN /usr/bin/clean_env.sh