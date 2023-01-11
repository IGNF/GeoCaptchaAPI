# syntax=docker/dockerfile:1
#Ajout registry UL GPF : 690uto8c.gra7.container-registry.ovh.net/gpf-dockerhub/library/
ARG DOCKER_REGISTRY=""
FROM ${DOCKER_REGISTRY}node:lts-alpine3.15 AS base

RUN mkdir app
WORKDIR /app
COPY ["package.json", "package-lock.json*","/app/"]


# On créé un stage dédié pour builder le front
# => cette étape n'est plus utilie dans la version minimaliste de David :-D
# FROM base AS builder
# RUN npm install
# RUN npm install -g parcel
# RUN mkdir /app/api
# COPY ./front /app/front
# RUN npm run front-build



# puis on fait une image minimaliste en mode PROD
FROM base as runner
ENV NODE_ENV=production
RUN npm install
COPY ./src /app/src
#COPY --from=builder /app/api/public /app/api/public
CMD [ "npm","run","api-start"]

