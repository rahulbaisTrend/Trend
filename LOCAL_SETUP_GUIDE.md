# Quick Local Setup Guide

Since the remote server isn't accessible from your phone, here's a simple local solution:

## Step 1: Find Your Computer's IP Address

**On Windows:**
```bash
ipconfig
```
Look for "IPv4 Address" under your WiFi adapter (usually starts with 192.168.x.x)

**On Mac/Linux:**
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
```
Look for the IP that starts with 192.168.x.x

## Step 2: Update Mobile App Configuration

Edit `mobile/src/config/api.ts` and replace the URL:

```typescript
// Replace with your computer's IP address
const LOCAL_API_URL = 'http://YOUR_IP_ADDRESS:5000/api';
export const API_BASE_URL = LOCAL_API_URL;
```

**Example:**
If your IP is 192.168.1.100, use:
```typescript
const LOCAL_API_URL = 'http://192.168.1.100:5000/api';
export const API_BASE_URL = LOCAL_API_URL;
```

## Step 3: Make Sure Both Devices Are Connected

- Your computer and phone must be on the same WiFi network
- Turn off any VPN on either device
- Make sure your computer's firewall allows port 5000

## Step 4: Test and Run

1. **Test connection**: Open `http://YOUR_IP_ADDRESS:5000` in your phone's browser
2. **Run mobile app**: 
   ```bash
   cd mobile
   npx expo start
   ```
3. **Login**: Use kapil@atulsave.info with existing password

This local setup will work immediately and fetch all real data from your database.