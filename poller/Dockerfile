FROM mcr.microsoft.com/playwright:v1.48.0-jammy

WORKDIR /app
COPY . .
RUN npm ci

WORKDIR /app/poller
RUN chmod +x docker-entrypoint.sh

CMD ["./docker-entrypoint.sh"]
