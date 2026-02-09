#!/bin/bash

# Twitter CLI Shell Wrapper
# Usage: ./twitter.sh <command> [args...]

cd /root/.openclaw/workspace/skills/twitter && npx ts-node cli.ts "$@"