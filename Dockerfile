# syntax=docker/dockerfile:1

# Step 1: Build the app in a temporary container
FROM node:24-alpine AS builder

WORKDIR /app

# Install dependencies against the committed lockfile first (better layer caching)
COPY package.json package-lock.json ./
RUN npm ci

# Copy the rest of the application and build
COPY . .
RUN npm run build

# Step 2: Smaller runtime image
FROM node:24-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
# The hosting platform injects PORT; Next reads it via `next start`
ENV PORT=3000

# Carry over the fully built app (incl. node_modules) from the builder
COPY --from=builder /app /app

EXPOSE 3000

CMD ["npm", "start"]
