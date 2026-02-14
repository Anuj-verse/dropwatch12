#!/bin/bash

# Cron job to update prices every hour
# Add to crontab: 0 * * * * /app/scripts/update_prices.sh

API_URL=$(grep REACT_APP_BACKEND_URL /app/frontend/.env | cut -d '=' -f2)

curl -X POST "$API_URL/api/cron/update-prices" \
  -H "Content-Type: application/json" \
  -s -o /dev/null

echo "Price update completed at $(date)" >> /var/log/price_updates.log