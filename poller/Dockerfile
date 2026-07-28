FROM mcr.microsoft.com/playwright:v1.48.0-jammy

# @supabase/supabase-js needs native WebSocket support, which requires
# Node 22+ — the Playwright base image ships an older Node, so upgrade it
# explicitly (same root cause/fix the GitHub Actions workflow needed).
ENV DEBIAN_FRONTEND=noninteractive
RUN curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y nodejs \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY . .
RUN npm ci

WORKDIR /app/poller
RUN chmod +x docker-entrypoint.sh

CMD ["./docker-entrypoint.sh"]
