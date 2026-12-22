@echo off
setlocal

cd /d "D:\VSCode\hrdb-lenard"

:: 1. Clear stale Next.js dev state (prevents HMR "hash mismatch" reload loop after a production build)
if exist ".next\dev" rmdir /s /q ".next\dev"

:: 2. Launch your dev server (npm runs predev: prisma generate + turbopack-ignore script)
start "HRDB Dev Server" cmd /k "npm run dev -- --hostname 0.0.0.0 --port 3000"