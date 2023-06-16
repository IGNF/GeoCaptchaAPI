FROM nginx:1.25-alpine

ENV API_ENDPOINT: ${API_ENDPOINT}

COPY src/public /usr/share/nginx/html
RUN echo "API_ENDOINT=${API_ENDOINT}" > /usr/share/nginx/html/.env