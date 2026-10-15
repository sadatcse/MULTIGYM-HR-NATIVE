# Multigym Staff — Employee App

React Native (Expo SDK 57, Expo Router) app for employees. It uses the same NestJS backend as the web admin panel.

## Features

| Tab / screen | What it does | Backend |
| --- | --- | --- |
| Home | Today's IN/OUT, month stats, next duties, leave balance, notices to acknowledge | several `/my` endpoints |
| Attendance | Month calendar heat-map and day-by-day punches (late, early leave, OT, HR corrections) | `GET /attendance/my?month=` |
| Roster | Next 3 weeks of duties (Morning/Evening/Friday/Special/Opening/Closing), temporary changes | `GET /roster/my` |
| Leave | Balances, applications with the 4-step tracker (In-Charge → Admin & HR → Director) | `GET /leave/my`, `/leave/my-balance` |
| Apply leave | Type, dates (calendar sheet), half day, reason, handover, PDF/photo attachments | `POST /leave/apply`, `POST /upload/*` |
| Leave status | Full recommendation trail with remarks; withdraw while pending | `GET /leave/:id`, `POST /leave/:id/cancel` |
| Notices | Unread / to-acknowledge filters; opening one records "seen"; acknowledge button | `/notice/my-notices`, `/notice/:id/seen`, `/notice/:id/acknowledge` |
| Profile | Personal & job info, career history timeline, change password, sign out | `/employee/me`, `/employee-history/my` |
| Tasks | Assigned instructions with filters (to do / overdue / submitted / done); detail with start, progress, proof upload (photo/PDF), submit for approval or mark complete | `/task/my-tasks`, `/task/:id`, `/task/:id/{start,progress,proof,submit,complete}` |
| Chat | Conversations with unread counts, new chat from the colleague directory, live thread (polls every 4 s), seen ticks | `/chat/conversations`, `/chat/messages/:id`, `POST /chat/messages`, `/employee/directory` |
| My Payslips | Finalized monthly payslips with full earnings / deductions breakdown | `GET /payroll/my-payslips` |
| Approvals | For In-Charges, HR and Directors: leave waiting for their stage; recommend / approve from the leave screen | `GET /leave/pending-for-me`, `POST /leave/:id/act` |

Tabs: Home · Attendance · Tasks · Chat · Leave · More (Roster, Notices, Payslips, Approvals, Profile). Chat shows an unread-messages badge and More an unread-notices badge (refreshed every minute). Approve/recommend controls only appear when the server says the user can act at that stage.

Employees sign in with the same email/password they use on the web panel. The session token is stored in SecureStore.

## Run

```bash
npm install
npx expo start          # scan the QR code with Expo Go, or press a / i
```

The default server is set in `app.json` → `expo.extra.apiUrl`. To use another backend (for example a local one), open **Server settings** on the login screen and enter e.g. `http://192.168.1.10:8000/api`.

## Build an Android APK / AAB

```bash
npx eas-cli@latest build -p android --profile preview      # APK for direct install
npx eas-cli@latest build -p android --profile production   # Play Store bundle
```

The Android package id is `com.multigym.staff` (in `app.json`).

## Structure

```
src/app/            routes (Expo Router)
  _layout.js        auth gate (Stack.Protected), splash
  login.js
  (tabs)/           Home, Attendance, Roster, Leave, Notices
  leave/apply.js, leave/[id].js, notice/[id].js, profile.js
src/components/     ui kit (animated cards, buttons, progress, skeletons), leave stepper + calendar, duty styles
src/lib/            api client, auth context, theme, formatting
```
