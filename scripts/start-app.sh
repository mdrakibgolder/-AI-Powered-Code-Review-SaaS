#!/bin/sh
set -e

echo "Running Prisma db push..."
npx prisma db push

echo "Starting Next.js server..."
npm run start
