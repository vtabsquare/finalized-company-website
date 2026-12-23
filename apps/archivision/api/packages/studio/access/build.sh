#!/bin/bash
set -eu
npm ci --omit=dev --no-fund --no-audit
