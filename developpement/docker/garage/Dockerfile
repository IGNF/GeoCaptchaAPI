FROM golang:1.22-alpine AS builder
RUN apk add --no-cache git

WORKDIR /
COPY main.go .

RUN go mod init github.com/IGN/garage-wrapper && \
    go build -o /garage-init

FROM dxflrs/garage:v2.1.0
COPY --from=builder /garage-init /garage-init
#COPY ./garage.toml /etc/garage.toml

ENTRYPOINT ["/garage-init"]
